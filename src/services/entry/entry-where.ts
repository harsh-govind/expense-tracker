import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { NO_CATEGORY } from "@/constants/entry/entry.constants";
import { fromDateKey } from "@/lib/date/date";
import { parseSearch } from "@/lib/entry/entry-filters";
import { parseMoney } from "@/lib/money/money";
import type { EntryFilters } from "@/types/entry/entry.types";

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

export function getEntryWhere(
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
