import "server-only";

import { prisma } from "@/lib/database/prisma";
import { toCsv } from "@/lib/data/csv";
import { toDateKey } from "@/lib/date/date";
import { OLDEST_FIRST } from "@/lib/entry/entry-order";

const ENTRY_COLUMNS = [
  "Date",
  "Time",
  "Type",
  "Title",
  "Amount",
  "Your share",
  "Just a record",
  "Account",
  "To account",
  "Category",
  "Tags",
  "Paid by",
  "Split",
  "Refund for",
  "Note",
];

function loadEntries(userId: string) {
  return prisma.entry.findMany({
    where: { userId },
    include: {
      account: { select: { name: true } },
      toAccount: { select: { name: true } },
      category: { select: { name: true } },
      paidBy: { select: { name: true } },
      refundOf: { select: { title: true } },
      tags: { select: { name: true } },
      shares: { include: { person: { select: { name: true } } } },
      attachments: { select: { name: true, kind: true } },
    },
    orderBy: OLDEST_FIRST,
  });
}

export async function exportEntriesCsv(userId: string) {
  const entries = await loadEntries(userId);

  return toCsv([
    ENTRY_COLUMNS,
    ...entries.map((entry) => [
      toDateKey(entry.date),
      entry.time ?? "",
      entry.type.toLowerCase(),
      entry.title,
      Number(entry.amount) / 100,
      Number(entry.myShare) / 100,
      entry.isRecord ? "yes" : "",
      entry.account?.name ?? "",
      entry.toAccount?.name ?? "",
      entry.category?.name ?? "",
      entry.tags.map(({ name }) => name).join(", "),
      entry.splitMode ? (entry.paidBy?.name ?? "You") : "",
      entry.shares
        .map(
          ({ person, amount }) =>
            `${person?.name ?? "You"}: ${Number(amount) / 100}`,
        )
        .join(", "),
      entry.refundOf?.title ?? "",
      entry.description,
    ]),
  ]);
}

export async function exportEverything(userId: string) {
  const where = { userId };
  const [
    accounts,
    categories,
    tags,
    people,
    entries,
    settlements,
    budgets,
    recurring,
    goals,
    history,
  ] = await Promise.all([
    prisma.moneyAccount.findMany({ where }),
    prisma.category.findMany({ where }),
    prisma.tag.findMany({ where }),
    prisma.person.findMany({ where }),
    loadEntries(userId),
    prisma.settlement.findMany({ where }),
    prisma.budget.findMany({
      where,
      include: {
        limits: true,
        categories: { select: { name: true } },
        tags: { select: { name: true } },
        accounts: { select: { name: true } },
      },
    }),
    prisma.recurring.findMany({ where }),
    prisma.goal.findMany({ where, include: { deposits: true } }),
    prisma.historyEvent.findMany({
      where,
      omit: { snapshot: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return JSON.stringify(
    {
      exportedAt: new Date(),
      amounts: "In paise. Divide by 100 for rupees.",
      accounts,
      categories,
      tags,
      people,
      entries,
      settlements,
      budgets,
      recurring,
      goals,
      history,
    },
    (key, value) =>
      key === "userId"
        ? undefined
        : typeof value === "bigint"
          ? Number(value)
          : value,
    2,
  );
}
