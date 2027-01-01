import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { ACCOUNT_TYPES } from "@/constants/account/account.constants";
import {
  ENTRY_PAGE_SIZE,
  NO_CATEGORY,
} from "@/constants/entry/entry.constants";
import { getBudgetEntryWhere } from "@/lib/budget/budget-where";
import { prisma } from "@/lib/database/prisma";
import { isDuplicateError } from "@/lib/database/prisma-errors";
import { fromDateKey, toDateKey, todayKey } from "@/lib/date/date";
import { parseSearch } from "@/lib/entry/entry-filters";
import { parseIcon, parseTone } from "@/lib/icon/icon-input";
import { formatMoney, parseMoney } from "@/lib/money/money";
import { getAccounts } from "@/services/account/account.service";
import { getCategories, getTags } from "@/services/category/category.service";
import { recordEvent, track } from "@/services/history/history-recorder";
import { canStoreAttachments } from "@/services/attachment/attachment-storage";
import { setEntryAttachments } from "@/services/attachment/attachment.service";
import { getPeople } from "@/services/person/person.service";
import type { ActionResult, SaveResult } from "@/types/action/action.types";
import type { BudgetRange, BudgetView } from "@/types/budget/budget.types";
import type {
  EntryDraft,
  EntryFilters,
  EntryFormOptions,
  EntryInput,
  EntryOrigin,
  EntrySort,
  EntrySummary,
  EntryTypeName,
  EntryView,
} from "@/types/entry/entry.types";

const MISSING_ENTRY = "That entry no longer exists.";

const ENTRY_INCLUDE = {
  account: { select: { name: true } },
  toAccount: { select: { name: true, type: true } },
  category: { select: { name: true, icon: true, tone: true } },
  paidBy: { select: { name: true } },
  tags: { select: { name: true }, orderBy: { name: "asc" } },
} satisfies Prisma.EntryInclude;

const ORDERS = {
  newest: [{ date: "desc" }, { createdAt: "desc" }],
  oldest: [{ date: "asc" }, { createdAt: "asc" }],
  largest: [{ amount: "desc" }, { date: "desc" }, { createdAt: "desc" }],
  smallest: [{ amount: "asc" }, { date: "desc" }, { createdAt: "desc" }],
} satisfies Record<EntrySort, Prisma.EntryOrderByWithRelationInput[]>;

type EntryRow = Prisma.EntryGetPayload<{ include: typeof ENTRY_INCLUDE }>;

function toEntryView(entry: EntryRow): EntryView {
  const source = entry.paidBy
    ? `${entry.paidBy.name} paid`
    : (entry.account?.name ?? "");
  const detail =
    entry.type === "TRANSFER"
      ? `${source} → ${entry.toAccount?.name ?? ""}`
      : [entry.category?.name, source].filter(Boolean).join(" · ");

  return {
    id: entry.id,
    type: entry.type,
    title: entry.title,
    icon:
      entry.type === "TRANSFER"
        ? "transfer"
        : (parseIcon(entry.category?.icon) ?? "other"),
    tone: parseTone(entry.category?.tone),
    isRecord: entry.isRecord,
    amount: Number(entry.amount),
    myShare: Number(entry.myShare),
    date: toDateKey(entry.date),
    detail,
    tags: entry.tags.map(({ name }) => name),
  };
}

async function findEntries(
  where: Prisma.EntryWhereInput,
  limit: number,
  sort: EntrySort = "newest",
) {
  const rows = await prisma.entry.findMany({
    where,
    include: ENTRY_INCLUDE,
    orderBy: ORDERS[sort],
    take: limit + 1,
  });

  return {
    entries: rows.slice(0, limit).map(toEntryView),
    hasMore: rows.length > limit,
  };
}

function matchesWord(word: string): Prisma.EntryWhereInput {
  const contains = { contains: word, mode: "insensitive" } as const;
  const amount = parseMoney(word.replace(/^₹/, ""));

  return {
    OR: [
      { title: contains },
      { description: contains },
      { category: { name: contains } },
      { account: { name: contains } },
      { toAccount: { name: contains } },
      { paidBy: { name: contains } },
      { shares: { some: { person: { name: contains } } } },
      {
        tags: {
          some: { name: { ...contains, contains: word.replace(/^#/, "") } },
        },
      },
      {
        attachments: { some: { OR: [{ name: contains }, { kind: contains }] } },
      },
      ...(amount === null ? [] : [{ amount }, { myShare: amount }]),
    ],
  };
}

function getEntryWhere(
  userId: string,
  filters: EntryFilters,
): Prisma.EntryWhereInput {
  const { accountIds, categoryIds, tagIds, personIds } = filters;
  const { include, exclude } = parseSearch(filters.query);
  const and: Prisma.EntryWhereInput[] = include.map(matchesWord);

  if (accountIds.length) {
    and.push({
      OR: [
        { accountId: { in: accountIds } },
        { toAccountId: { in: accountIds } },
      ],
    });
  }

  if (categoryIds.length) {
    and.push({
      OR: [
        { categoryId: { in: categoryIds } },
        ...(categoryIds.includes(NO_CATEGORY)
          ? [{ categoryId: null, type: { not: "TRANSFER" as const } }]
          : []),
      ],
    });
  }

  if (personIds.length) {
    and.push({
      OR: [
        { paidById: { in: personIds } },
        { shares: { some: { personId: { in: personIds } } } },
      ],
    });
  }

  if (filters.hasAttachment !== null) {
    and.push({
      attachments: filters.hasAttachment ? { some: {} } : { none: {} },
    });
  }

  return {
    userId,
    type: filters.type ?? undefined,
    isRecord: filters.isRecord ?? undefined,
    tags: tagIds.length ? { some: { id: { in: tagIds } } } : undefined,
    date: {
      gte: filters.from ? fromDateKey(filters.from) : undefined,
      lte: filters.to ? fromDateKey(filters.to) : undefined,
    },
    amount: { gte: filters.min ?? undefined, lte: filters.max ?? undefined },
    AND: and,
    NOT: exclude.map(matchesWord),
  };
}

export function listEntries(userId: string, filters: EntryFilters) {
  return findEntries(
    getEntryWhere(userId, filters),
    filters.limit,
    filters.sort,
  );
}

export async function summarizeEntries(
  userId: string,
  filters: EntryFilters,
): Promise<EntrySummary> {
  const groups = await prisma.entry.groupBy({
    by: ["type", "isRecord"],
    where: getEntryWhere(userId, filters),
    _count: true,
    _sum: { myShare: true },
  });
  const sum = (type: EntryTypeName) =>
    Number(
      groups.find((group) => group.type === type && !group.isRecord)?._sum
        .myShare ?? 0,
    );

  return {
    count: groups.reduce((total, { _count }) => total + _count, 0),
    spent: sum("EXPENSE"),
    income: sum("INCOME"),
  };
}

export async function listBudgetEntries(
  userId: string,
  budget: BudgetView,
  range: BudgetRange,
) {
  return findEntries(
    getBudgetEntryWhere(userId, budget, range),
    ENTRY_PAGE_SIZE,
  );
}

export async function getEntryDraft(
  userId: string,
  id: string,
): Promise<EntryDraft | null> {
  const entry = await prisma.entry.findFirst({
    where: { id, userId },
    include: {
      shares: { orderBy: { id: "asc" } },
      tags: true,
      attachments: {
        select: { id: true, name: true, type: true, kind: true },
        orderBy: { id: "asc" },
      },
    },
  });

  if (!entry) {
    return null;
  }

  return {
    id: entry.id,
    type: entry.type,
    title: entry.title,
    description: entry.description,
    isRecord: entry.isRecord,
    amount: Number(entry.amount),
    date: toDateKey(entry.date),
    accountId: entry.accountId,
    toAccountId: entry.toAccountId,
    categoryId: entry.categoryId,
    paidById: entry.paidById,
    splitMode: entry.splitMode,
    participants: entry.shares.map(({ personId, amount, percent }) => ({
      personId,
      value: percent ?? Number(amount),
    })),
    tags: entry.tags.map(({ name }) => name),
    attachments: entry.attachments,
  };
}

export async function getEntryFormOptions(
  userId: string,
  entry: EntryDraft | null = null,
): Promise<EntryFormOptions> {
  const [accounts, categories, tags, people, latest] = await Promise.all([
    getAccounts(userId),
    getCategories(userId),
    getTags(userId),
    getPeople(userId),
    prisma.entry.findFirst({
      where: {
        userId,
        type: "EXPENSE",
        isRecord: false,
        account: { is: { archivedAt: null } },
      },
      orderBy: { createdAt: "desc" },
      select: { accountId: true },
    }),
  ]);
  const usable = accounts.filter(
    ({ id, isArchived }) =>
      !isArchived || id === entry?.accountId || id === entry?.toAccountId,
  );

  return {
    accounts: usable,
    categories,
    tags,
    people,
    defaultAccountId: latest?.accountId ?? usable[0]?.id ?? null,
    canAddAttachments: canStoreAttachments,
    today: todayKey(),
  };
}

export async function findMissingReference(userId: string, input: EntryInput) {
  const accountIds = [input.accountId, input.toAccountId].filter(
    (id) => id !== null,
  );
  const personIds = [
    ...new Set(
      [input.paidById, ...input.shares.map(({ personId }) => personId)].filter(
        (id) => id !== null,
      ),
    ),
  ];
  const [accounts, people, category] = await Promise.all([
    prisma.moneyAccount.findMany({
      where: { userId, id: { in: accountIds } },
      select: { id: true, name: true, type: true },
    }),
    prisma.person.count({ where: { userId, id: { in: personIds } } }),
    input.categoryId
      ? prisma.category.findFirst({
          where: {
            userId,
            id: input.categoryId,
            type: input.type === "INCOME" ? "INCOME" : "EXPENSE",
          },
          select: { name: true },
        })
      : null,
  ]);

  return {
    isMissing:
      accounts.length !== accountIds.length ||
      people !== personIds.length ||
      (input.categoryId !== null && !category),
    category,
    toAccount: accounts.find(({ id }) => id === input.toAccountId),
  };
}

async function writeEntry(
  userId: string,
  id: string | null,
  input: EntryInput,
  origin?: EntryOrigin,
): Promise<SaveResult> {
  const { isMissing, category, toAccount } = await findMissingReference(
    userId,
    input,
  );

  if (isMissing) {
    return {
      ok: false,
      error: "Something you picked no longer exists. Reload and try again.",
    };
  }

  const { shares, tags, date, title, attachments, ...fields } = input;
  const fallbackTitle =
    input.type === "TRANSFER"
      ? toAccount?.type === "CREDIT_CARD"
        ? `${ACCOUNT_TYPES.CREDIT_CARD.label} payment`
        : "Transfer"
      : (category?.name ?? (input.type === "INCOME" ? "Income" : "Expense"));
  const myShare = shares.length
    ? (shares.find(({ personId }) => personId === null)?.amount ?? 0)
    : input.amount;
  const data = {
    ...fields,
    title: title || fallbackTitle,
    date: fromDateKey(date),
    myShare,
  };
  const tagLinks = tags.map((name) => ({
    where: { userId_name: { userId, name } },
    create: { userId, name },
  }));

  if (!id) {
    const entry = await prisma.entry.create({
      select: { id: true },
      data: {
        ...data,
        userId,
        ...(origin && "recurringId" in origin
          ? {
              recurringId: origin.recurringId,
              recurringOn: fromDateKey(origin.date),
            }
          : origin),
        shares: { createMany: { data: shares } },
        tags: { connectOrCreate: tagLinks },
      },
    });

    if (attachments?.length) {
      await setEntryAttachments(userId, entry.id, attachments);
    }

    return { ok: true, id: entry.id };
  }

  const count = await prisma.entry.count({ where: { id, userId } });

  if (!count) {
    return { ok: false, error: MISSING_ENTRY };
  }

  await prisma.entry.update({
    where: { id, userId },
    data: {
      ...data,
      shares: { deleteMany: {}, createMany: { data: shares } },
      tags: { set: [], connectOrCreate: tagLinks },
    },
  });

  if (attachments) {
    await setEntryAttachments(userId, id, attachments);
  }

  return { ok: true, id };
}

async function deleteEntry(userId: string, id: string): Promise<ActionResult> {
  await setEntryAttachments(userId, id, []);
  const { count } = await prisma.entry.deleteMany({ where: { id, userId } });
  return count ? { ok: true } : { ok: false, error: MISSING_ENTRY };
}

export function saveEntry(
  userId: string,
  id: string | null,
  input: EntryInput,
  origin?: EntryOrigin,
): Promise<SaveResult> {
  return track(userId, "ENTRY", id, () =>
    writeEntry(userId, id, input, origin),
  );
}

export function removeEntry(userId: string, id: string): Promise<ActionResult> {
  return track(userId, "ENTRY", id, () => deleteEntry(userId, id));
}

export async function markEntries(
  userId: string,
  ids: string[],
  isRecord: boolean,
) {
  const entries = await prisma.entry.findMany({
    where: { userId, id: { in: ids }, isRecord: !isRecord },
    select: { id: true, title: true, amount: true, date: true },
    orderBy: { date: "asc" },
  });

  if (!entries.length) {
    return 0;
  }

  const lines = entries.map(
    ({ title, amount, date }) =>
      `${toDateKey(date)}  ${formatMoney(Number(amount))}  ${title}`,
  );
  await prisma.entry.updateMany({
    where: { userId, id: { in: entries.map(({ id }) => id) } },
    data: { isRecord },
  });
  await recordEvent(userId, {
    action: "UPDATE",
    area: "ENTRY",
    itemId: null,
    title: `group of ${entries.length}`,
    changes: [
      {
        field: "Just a record",
        before: isRecord ? null : lines,
        after: isRecord ? lines : null,
      },
    ],
  });
  return entries.length;
}

export async function saveEntryOnce(
  userId: string,
  clientKey: string,
  input: EntryInput,
): Promise<SaveResult> {
  const findSaved = () =>
    prisma.entry.findUnique({
      where: { userId_clientKey: { userId, clientKey } },
      select: { id: true },
    });
  const saved = await findSaved();

  if (saved) {
    return { ok: true, id: saved.id };
  }

  try {
    return await saveEntry(userId, null, input, { clientKey });
  } catch (error) {
    const other = isDuplicateError(error) ? await findSaved() : null;

    if (other) {
      return { ok: true, id: other.id };
    }

    throw error;
  }
}
