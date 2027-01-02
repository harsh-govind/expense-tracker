import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { APP_ROUTES } from "@/constants/app/app.constants";
import {
  RECURRING_CATCH_UP,
  UPCOMING_DAYS,
} from "@/constants/recurring/recurring.constants";
import { prisma } from "@/lib/database/prisma";
import { isDuplicateError } from "@/lib/database/prisma-errors";
import {
  addDays,
  formatDate,
  fromDateKey,
  toDateKey,
  todayKey,
} from "@/lib/date/date";
import { parseEntryInput } from "@/lib/entry/entry-input";
import { parseIcon, parseTone } from "@/lib/icon/icon-input";
import { formatMoney } from "@/lib/money/money";
import {
  getOccurrenceAfter,
  getOccurrenceFrom,
} from "@/lib/recurring/recurring-schedule";
import { getCardCycles } from "@/services/account/card.service";
import { getBudgetAlerts } from "@/services/budget/budget.service";
import {
  findMissingReference,
  saveEntry,
} from "@/services/entry/entry.service";
import { runAsSource } from "@/services/history/history-actor";
import { track } from "@/services/history/history-recorder";
import { notify } from "@/services/notification/notification.service";
import type { ActionResult, SaveResult } from "@/types/action/action.types";
import type {
  RecurringInput,
  RecurringSchedule,
  RecurringTemplate,
  RecurringView,
  UpcomingItem,
} from "@/types/recurring/recurring.types";

const MISSING_RECURRING = "That recurring entry no longer exists.";

const BROKEN_RECURRING =
  "Its account or a person in the split is gone. Edit it to start again.";

const RECURRING_SOURCE = "Recurring entry";

type RecurringRow = Prisma.RecurringGetPayload<object>;

function toSchedule(row: RecurringRow): RecurringSchedule {
  return {
    period: row.period as RecurringSchedule["period"],
    startsOn: toDateKey(row.startsOn),
    endsOn: row.endsOn ? toDateKey(row.endsOn) : null,
  };
}

function toTemplate(row: RecurringRow) {
  return row.template as unknown as RecurringTemplate;
}

function toDate(key: string | null) {
  return key ? fromDateKey(key) : null;
}

export async function getRecurring(userId: string): Promise<RecurringView[]> {
  const [rows, categories, accounts, people] = await Promise.all([
    prisma.recurring.findMany({
      where: { userId },
      orderBy: [{ nextOn: { sort: "asc", nulls: "last" } }, { id: "asc" }],
    }),
    prisma.category.findMany({ where: { userId } }),
    prisma.moneyAccount.findMany({
      where: { userId },
      select: { id: true, name: true },
    }),
    prisma.person.findMany({
      where: { userId },
      select: { id: true, name: true },
    }),
  ]);
  const nameOf = (items: { id: string; name: string }[], id: string | null) =>
    items.find((item) => item.id === id)?.name;

  return rows.map((row) => {
    const template = toTemplate(row);
    const category = categories.find(({ id }) => id === template.categoryId);
    const payer = nameOf(people, template.paidById);
    const source = payer
      ? `${payer} pays`
      : nameOf(accounts, template.accountId);

    return {
      ...toSchedule(row),
      id: row.id,
      template,
      title: row.title,
      type: template.type,
      amount: template.amount,
      icon:
        template.type === "TRANSFER"
          ? "transfer"
          : (parseIcon(category?.icon) ?? "other"),
      tone: parseTone(category?.tone),
      detail: [
        template.type === "TRANSFER"
          ? `${source} → ${nameOf(accounts, template.toAccountId)}`
          : source,
      ]
        .filter(Boolean)
        .join(" · "),
      nextOn: row.nextOn ? toDateKey(row.nextOn) : null,
      isAutomatic: row.isAutomatic,
      remindDays: row.remindDays,
      isPaused: row.pausedAt !== null,
      lastError: row.lastError,
    };
  });
}

export async function getUpcoming(
  userId: string,
  recurring?: RecurringView[],
): Promise<UpcomingItem[]> {
  const today = todayKey();
  const end = addDays(today, UPCOMING_DAYS);
  const [items, cycles] = await Promise.all([
    recurring ?? getRecurring(userId),
    getCardCycles(userId, today),
  ]);
  const upcoming: UpcomingItem[] = [];

  for (const item of items) {
    let date = item.isPaused ? null : item.nextOn;

    while (date && date <= end) {
      upcoming.push({
        key: `${item.id}:${date}`,
        recurringId: item.id,
        title: item.title,
        type: item.type,
        amount: item.amount,
        date,
        icon: item.icon,
        tone: item.tone,
        isNext: date === item.nextOn,
        isAutomatic: item.isAutomatic,
        href: `${APP_ROUTES.recurring}/${item.id}`,
      });
      date = getOccurrenceAfter(item, date);
    }
  }

  for (const cycle of cycles) {
    if (cycle.remaining > 0 && cycle.dueOn <= end) {
      upcoming.push({
        key: `card:${cycle.accountId}`,
        recurringId: null,
        title: `${cycle.name} bill`,
        type: "TRANSFER",
        amount: cycle.remaining,
        date: cycle.dueOn,
        icon: "card",
        tone: cycle.tone,
        isNext: true,
        isAutomatic: false,
        href: `${APP_ROUTES.add}?type=TRANSFER&to=${cycle.accountId}&amount=${cycle.remaining}`,
      });
    }
  }

  return upcoming.sort((a, b) => a.date.localeCompare(b.date));
}

async function resolveTitle(userId: string, input: RecurringInput) {
  const { template, startsOn } = input;
  const reference = await findMissingReference(userId, {
    ...template,
    date: startsOn,
    time: null,
    attachments: null,
    refundOfId: null,
    shares: template.participants.map(({ personId, value }) => ({
      personId,
      amount: value,
      percent: null,
    })),
  });

  return reference.isMissing
    ? null
    : template.title ||
        (template.type === "TRANSFER"
          ? `Payment to ${reference.toAccount?.name}`
          : (reference.category?.name ??
            (template.type === "INCOME" ? "Income" : "Expense")));
}

async function writeRecurring(
  userId: string,
  id: string | null,
  input: RecurringInput,
): Promise<SaveResult> {
  const [title, existing] = await Promise.all([
    resolveTitle(userId, input),
    id ? prisma.recurring.findFirst({ where: { id, userId } }) : null,
  ]);

  if (id && !existing) {
    return { ok: false, error: MISSING_RECURRING };
  }

  if (!title) {
    return {
      ok: false,
      error: "Something you picked no longer exists. Reload and try again.",
    };
  }

  const old = existing ? toSchedule(existing) : null;
  const isSameSchedule =
    old?.period === input.period &&
    old.startsOn === input.startsOn &&
    old.endsOn === input.endsOn;
  const data = {
    title,
    template: { ...input.template, title } as unknown as Prisma.InputJsonValue,
    period: input.period,
    startsOn: fromDateKey(input.startsOn),
    endsOn: toDate(input.endsOn),
    isAutomatic: input.isAutomatic,
    remindDays: input.remindDays,
    lastError: null,
  };

  if (!id || !existing) {
    const created = await prisma.recurring.create({
      data: { ...data, userId, nextOn: fromDateKey(input.startsOn) },
      select: { id: true },
    });
    return { ok: true, id: created.id };
  }

  await prisma.recurring.update({
    where: { id, userId },
    data: {
      ...data,
      pausedAt: existing.lastError ? null : undefined,
      nextOn: isSameSchedule
        ? undefined
        : toDate(getOccurrenceFrom(input, todayKey())),
    },
  });
  return { ok: true, id };
}

async function addOccurrence(row: RecurringRow, date: string) {
  const parsed = parseEntryInput({ ...toTemplate(row), date });

  if (!parsed.ok) {
    return parsed;
  }

  const { categoryId } = parsed.value;
  const hasCategory = categoryId
    ? await prisma.category.count({
        where: { id: categoryId, userId: row.userId },
      })
    : 0;
  const value = {
    ...parsed.value,
    categoryId: hasCategory ? categoryId : null,
  };

  try {
    const result = await saveEntry(row.userId, null, value, {
      recurringId: row.id,
      date,
    });

    if (result.ok && value.type === "EXPENSE") {
      await getBudgetAlerts(row.userId, value);
    }

    return result;
  } catch (error) {
    if (isDuplicateError(error)) {
      return { ok: true as const, id: "" };
    }

    throw error;
  }
}

async function advance(row: RecurringRow, date: string) {
  await prisma.recurring.updateMany({
    where: { id: row.id, nextOn: fromDateKey(date) },
    data: { nextOn: toDate(getOccurrenceAfter(toSchedule(row), date)) },
  });
}

function showDay(date: string) {
  return formatDate(date, { day: "numeric", month: "short" });
}

export async function addDueEntries(row: RecurringRow, today = todayKey()) {
  let next = row.nextOn ? toDateKey(row.nextOn) : null;

  for (
    let count = 0;
    next && next <= today && count < RECURRING_CATCH_UP;
    count += 1
  ) {
    const date = next;
    const result = await runAsSource(RECURRING_SOURCE, () =>
      addOccurrence(row, date),
    );

    if (!result.ok) {
      await prisma.recurring.update({
        where: { id: row.id },
        data: { lastError: BROKEN_RECURRING, pausedAt: new Date() },
      });
      await notify(row.userId, {
        kind: "BILL",
        key: `recurring:${row.id}:${date}:failed`,
        title: `${row.title} wasn't added`,
        body: BROKEN_RECURRING,
        href: `${APP_ROUTES.recurring}/${row.id}`,
      });
      return;
    }

    await advance(row, date);

    if (date >= addDays(today, -1)) {
      await notify(row.userId, {
        kind: "BILL",
        key: `recurring:${row.id}:${date}:added`,
        title: `${row.title} added`,
        body: `${formatMoney(toTemplate(row).amount)} for ${showDay(date)}`,
        href: result.id ? `/entries/${result.id}` : APP_ROUTES.recurring,
      });
    }

    next = getOccurrenceAfter(toSchedule(row), date);
  }
}

export async function saveRecurring(
  userId: string,
  id: string | null,
  input: RecurringInput,
): Promise<SaveResult> {
  const result = await track(userId, "RECURRING", id, () =>
    writeRecurring(userId, id, input),
  );

  if (result.ok && input.isAutomatic) {
    const row = await prisma.recurring.findFirst({
      where: { id: result.id, userId, pausedAt: null },
    });

    if (row) {
      await addDueEntries(row);
    }
  }

  return result;
}

async function findRecurring(userId: string, id: string) {
  return prisma.recurring.findFirst({ where: { id, userId } });
}

export async function addNextEntry(
  userId: string,
  id: string,
): Promise<ActionResult> {
  const row = await findRecurring(userId, id);

  if (!row?.nextOn) {
    return { ok: false, error: MISSING_RECURRING };
  }

  const date = toDateKey(row.nextOn);
  const result = await addOccurrence(row, date);

  if (!result.ok) {
    return result;
  }

  await advance(row, date);
  return { ok: true };
}

export async function skipNextEntry(
  userId: string,
  id: string,
): Promise<ActionResult> {
  const row = await findRecurring(userId, id);

  if (!row?.nextOn) {
    return { ok: false, error: MISSING_RECURRING };
  }

  const date = toDateKey(row.nextOn);
  return track(userId, "RECURRING", id, async () => {
    await advance(row, date);
    return { ok: true };
  });
}

export function pauseRecurring(
  userId: string,
  id: string,
  isPaused: boolean,
): Promise<ActionResult> {
  return track(userId, "RECURRING", id, async () => {
    const row = await findRecurring(userId, id);

    if (!row) {
      return { ok: false, error: MISSING_RECURRING };
    }

    await prisma.recurring.update({
      where: { id, userId },
      data: isPaused
        ? { pausedAt: new Date() }
        : {
            pausedAt: null,
            lastError: null,
            nextOn: toDate(getOccurrenceFrom(toSchedule(row), todayKey())),
          },
    });
    return { ok: true };
  });
}

export function removeRecurring(
  userId: string,
  id: string,
): Promise<ActionResult> {
  return track(userId, "RECURRING", id, async () => {
    const { count } = await prisma.recurring.deleteMany({
      where: { id, userId },
    });
    return count ? { ok: true } : { ok: false, error: MISSING_RECURRING };
  });
}
