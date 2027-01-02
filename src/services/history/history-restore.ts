import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/database/prisma";
import { isDuplicateError } from "@/lib/database/prisma-errors";
import { fromDateKey } from "@/lib/date/date";
import { findLimitProblem } from "@/services/account/shared-limit.service";
import { getRefundTarget } from "@/services/entry/refund.service";
import { track } from "@/services/history/history-recorder";
import { setEntryAttachments } from "@/services/attachment/attachment.service";
import type { AttachmentLink } from "@/types/attachment/attachment.types";
import type { ActionResult } from "@/types/action/action.types";
import type { TrackedArea } from "@/types/history/history.types";

type Restorer<Data> = (
  userId: string,
  id: string,
  data: Data,
) => Promise<ActionResult>;

interface EntryData
  extends Pick<
    Prisma.EntryUncheckedCreateInput,
    | "type"
    | "title"
    | "description"
    | "amount"
    | "myShare"
    | "isRecord"
    | "time"
    | "splitMode"
  > {
  date: string;
  accountId: string | null;
  toAccountId: string | null;
  categoryId: string | null;
  paidById: string | null;
  shares: {
    personId: string | null;
    amount: number;
    percent: number | null;
  }[];
  tags: string[];
  attachments?: AttachmentLink[];
  refundOfId?: string | null;
  refundIds?: string[];
}

interface BudgetData
  extends Pick<
    Prisma.BudgetUncheckedCreateInput,
    "name" | "period" | "rollsOver" | "alertAt"
  > {
  startsOn: string;
  endsOn: string | null;
  isPaused: boolean;
  categoryIds: string[];
  accountIds: string[];
  tags: string[];
  limits: { startsOn: string; amount: number }[];
}

interface RecurringData
  extends Pick<
    Prisma.RecurringUncheckedCreateInput,
    "title" | "template" | "period" | "isAutomatic" | "remindDays"
  > {
  startsOn: string;
  endsOn: string | null;
  nextOn: string | null;
  isPaused: boolean;
}

interface GoalData
  extends Pick<
    Prisma.GoalUncheckedCreateInput,
    "name" | "icon" | "tone" | "target"
  > {
  targetOn: string | null;
  deposits: { id: string; amount: number; date: string; note: string }[];
}

interface PersonData {
  name: string;
  tone: string;
}

interface SettlementData
  extends Pick<
    Prisma.SettlementUncheckedCreateInput,
    "direction" | "amount" | "note"
  > {
  personId: string;
  accountId: string | null;
  date: string;
}

interface AccountData
  extends Pick<
    Prisma.MoneyAccountUncheckedCreateInput,
    | "name"
    | "type"
    | "tone"
    | "lastFour"
    | "openingBalance"
    | "creditLimit"
    | "statementDay"
    | "dueDay"
  > {
  linkedAccountId: string | null;
  limitAccountId?: string | null;
  isArchived: boolean;
}

interface CategoryData
  extends Pick<
    Prisma.CategoryUncheckedCreateInput,
    "type" | "name" | "icon" | "tone" | "position"
  > {
  entryIds: string[];
}

interface TagData {
  name: string;
  entryIds: string[];
}

const DONE: ActionResult = { ok: true };

function toIds(ids: (string | null)[]) {
  return [...new Set(ids.filter((id) => id !== null))];
}

async function findMissing(
  userId: string,
  accountIds: string[],
  personIds: string[],
): Promise<ActionResult> {
  const [accounts, people] = await Promise.all([
    prisma.moneyAccount.count({ where: { userId, id: { in: accountIds } } }),
    prisma.person.count({ where: { userId, id: { in: personIds } } }),
  ]);

  if (accounts !== accountIds.length) {
    return { ok: false, error: "Restore the account it uses first." };
  }

  return people === personIds.length
    ? DONE
    : { ok: false, error: "Restore the people it's shared with first." };
}

function toTagLinks(userId: string, tags: string[]) {
  return tags.map((name) => ({
    where: { userId_name: { userId, name } },
    create: { userId, name },
  }));
}

const restoreEntry: Restorer<EntryData> = async (userId, id, data) => {
  const {
    shares,
    tags,
    date,
    categoryId,
    attachments = [],
    refundOfId,
    refundIds = [],
    ...fields
  } = data;
  const missing = await findMissing(
    userId,
    toIds([data.accountId, data.toAccountId]),
    toIds([data.paidById, ...shares.map(({ personId }) => personId)]),
  );

  if (!missing.ok) {
    return missing;
  }

  const [category, refundOf, refunded] = await Promise.all([
    categoryId
      ? prisma.category.count({ where: { id: categoryId, userId } })
      : 0,
    refundOfId ? getRefundTarget(userId, refundOfId, id) : null,
    prisma.entry.aggregate({
      where: { userId, refundOfId: id },
      _sum: { amount: true },
    }),
  ]);
  const linked = Number(refunded._sum.amount ?? 0);

  if (linked && (data.type !== "EXPENSE" || linked > Number(data.amount))) {
    return { ok: false, error: "Unlink its refunds first." };
  }

  const values = {
    ...fields,
    date: fromDateKey(date),
    categoryId: category ? categoryId : null,
    refundOfId:
      refundOf && refundOf.left >= Number(data.amount) ? refundOf.id : null,
  };
  const isDeleted = !(await prisma.entry.count({ where: { id, userId } }));

  await prisma.entry.upsert({
    where: { id, userId },
    create: {
      ...values,
      id,
      userId,
      shares: { createMany: { data: shares } },
      tags: { connectOrCreate: toTagLinks(userId, tags) },
    },
    update: {
      ...values,
      shares: { deleteMany: {}, createMany: { data: shares } },
      tags: { set: [], connectOrCreate: toTagLinks(userId, tags) },
    },
  });
  await setEntryAttachments(userId, id, attachments);

  if (isDeleted && refundIds.length) {
    await prisma.entry.updateMany({
      where: {
        userId,
        id: { in: refundIds },
        type: "INCOME",
        refundOfId: null,
      },
      data: { refundOfId: id },
    });
  }

  return DONE;
};

const restoreBudget: Restorer<BudgetData> = async (userId, id, data) => {
  const { categoryIds, accountIds, tags, limits, isPaused, ...fields } = data;
  const [categories, accounts] = await Promise.all([
    prisma.category.findMany({
      where: { userId, id: { in: categoryIds } },
      select: { id: true },
    }),
    prisma.moneyAccount.findMany({
      where: { userId, id: { in: accountIds } },
      select: { id: true },
    }),
  ]);

  if (
    (categoryIds.length && !categories.length) ||
    (accountIds.length && !accounts.length)
  ) {
    return {
      ok: false,
      error: "Restore the category or account it covers first.",
    };
  }

  const values = {
    ...fields,
    startsOn: fromDateKey(data.startsOn),
    endsOn: data.endsOn ? fromDateKey(data.endsOn) : null,
    pausedAt: isPaused ? new Date() : null,
  };
  const amounts = limits.map(({ startsOn, amount }) => ({
    amount,
    startsOn: fromDateKey(startsOn),
  }));

  await prisma.budget.upsert({
    where: { id, userId },
    create: {
      ...values,
      id,
      userId,
      categories: { connect: categories },
      accounts: { connect: accounts },
      tags: { connectOrCreate: toTagLinks(userId, tags) },
      limits: { createMany: { data: amounts } },
    },
    update: {
      ...values,
      categories: { set: categories },
      accounts: { set: accounts },
      tags: { set: [], connectOrCreate: toTagLinks(userId, tags) },
      limits: { deleteMany: {}, createMany: { data: amounts } },
    },
  });
  return DONE;
};

const restoreRecurring: Restorer<RecurringData> = async (userId, id, data) => {
  const { isPaused, startsOn, endsOn, nextOn, ...fields } = data;
  const values = {
    ...fields,
    startsOn: fromDateKey(startsOn),
    endsOn: endsOn ? fromDateKey(endsOn) : null,
    nextOn: nextOn ? fromDateKey(nextOn) : null,
    pausedAt: isPaused ? new Date() : null,
    lastError: null,
  };
  await prisma.recurring.upsert({
    where: { id, userId },
    create: { ...values, id, userId },
    update: values,
  });
  return DONE;
};

const restoreGoal: Restorer<GoalData> = async (userId, id, data) => {
  const { targetOn, deposits, ...fields } = data;
  const values = {
    ...fields,
    targetOn: targetOn ? fromDateKey(targetOn) : null,
  };
  const rows = deposits.map(({ date, ...deposit }) => ({
    ...deposit,
    date: fromDateKey(date),
  }));
  await prisma.goal.upsert({
    where: { id, userId },
    create: {
      ...values,
      id,
      userId,
      deposits: { createMany: { data: rows } },
    },
    update: {
      ...values,
      deposits: { deleteMany: {}, createMany: { data: rows } },
    },
  });
  return DONE;
};

const restorePerson: Restorer<PersonData> = async (userId, id, data) => {
  await prisma.person.upsert({
    where: { id, userId },
    create: { ...data, id, userId },
    update: data,
  });
  return DONE;
};

const restoreSettlement: Restorer<SettlementData> = async (
  userId,
  id,
  data,
) => {
  const missing = await findMissing(userId, toIds([data.accountId]), [
    data.personId,
  ]);

  if (!missing.ok) {
    return missing;
  }

  const values = { ...data, date: fromDateKey(data.date) };
  await prisma.settlement.upsert({
    where: { id, userId },
    create: { ...values, id, userId },
    update: values,
  });
  return DONE;
};

const restoreAccount: Restorer<AccountData> = async (userId, id, data) => {
  const { isArchived, ...fields } = data;
  const missing = await findMissing(userId, toIds([data.linkedAccountId]), []);

  if (!missing.ok) {
    return missing;
  }

  const problem = await findLimitProblem(
    userId,
    id,
    data.limitAccountId ?? null,
  );

  if (problem) {
    return {
      ok: false,
      error: "The card it shared a limit with isn't available any more.",
    };
  }

  const values = { ...fields, archivedAt: isArchived ? new Date() : null };
  await prisma.moneyAccount.upsert({
    where: { id, userId },
    create: { ...values, id, userId },
    update: values,
  });
  return DONE;
};

const restoreCategory: Restorer<CategoryData> = async (userId, id, data) => {
  const { entryIds, ...values } = data;
  await prisma.category.upsert({
    where: { id, userId },
    create: { ...values, id, userId },
    update: values,
  });
  await prisma.entry.updateMany({
    where: {
      userId,
      id: { in: entryIds },
      categoryId: null,
      type: values.type,
    },
    data: { categoryId: id },
  });
  return DONE;
};

const restoreTag: Restorer<TagData> = async (userId, id, data) => {
  const entries = await prisma.entry.findMany({
    where: { userId, id: { in: data.entryIds } },
    select: { id: true },
  });
  await prisma.tag.upsert({
    where: { id, userId },
    create: {
      id,
      userId,
      name: data.name,
      entries: { connect: entries },
    },
    update: { name: data.name, entries: { connect: entries } },
  });
  return DONE;
};

const RESTORERS: Record<TrackedArea, Restorer<never>> = {
  ENTRY: restoreEntry,
  BUDGET: restoreBudget,
  RECURRING: restoreRecurring,
  GOAL: restoreGoal,
  PERSON: restorePerson,
  SETTLEMENT: restoreSettlement,
  ACCOUNT: restoreAccount,
  CATEGORY: restoreCategory,
  TAG: restoreTag,
};

export async function restoreEvent(
  userId: string,
  eventId: string,
): Promise<ActionResult> {
  const event = await prisma.historyEvent.findFirst({
    where: {
      id: eventId,
      userId,
      itemId: { not: null },
      snapshot: { not: Prisma.DbNull },
    },
  });

  if (!event?.itemId || event.area === "ACCESS" || event.area === "IMPORT") {
    return { ok: false, error: "That can't be restored." };
  }

  const area = event.area as TrackedArea;
  const { itemId, snapshot } = event;

  try {
    return await track(
      userId,
      area,
      itemId,
      () => RESTORERS[area](userId, itemId, snapshot as never),
      true,
    );
  } catch (error) {
    if (isDuplicateError(error)) {
      return {
        ok: false,
        error: "Something else has that name now. Rename it first.",
      };
    }

    throw error;
  }
}

export async function undoDelete(
  userId: string,
  itemId: string,
): Promise<ActionResult> {
  const event = await prisma.historyEvent.findFirst({
    where: { userId, itemId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, action: true },
  });

  return event?.action === "DELETE"
    ? restoreEvent(userId, event.id)
    : { ok: false, error: "That was already restored." };
}
