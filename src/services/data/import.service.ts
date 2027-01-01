import "server-only";

import { prisma } from "@/lib/database/prisma";
import { fromDateKey, toDateKey } from "@/lib/date/date";
import { parseEntryInput } from "@/lib/entry/entry-input";
import { formatMoney } from "@/lib/money/money";
import { recordEvent } from "@/services/history/history-recorder";
import type { ActionResult } from "@/types/action/action.types";
import type {
  ImportBatchView,
  ImportPreview,
  ImportResult,
  ImportRow,
  StatementRow,
} from "@/types/data/data.types";
import type { EntryInput } from "@/types/entry/entry.types";

const KNOWN_ENTRIES = 3000;

const MISSING_ACCOUNT = "That account no longer exists.";

function toTitleKey(title: string) {
  return title
    .toLowerCase()
    .replace(/[\d@._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function toDuplicateKey(date: string, amount: number, isIn: boolean) {
  return `${date}:${amount}:${isIn}`;
}

export async function previewImport(
  userId: string,
  accountId: string,
  rows: StatementRow[],
): Promise<ImportPreview> {
  const account = await prisma.moneyAccount.findFirst({
    where: { id: accountId, userId },
    select: { id: true },
  });

  if (!account || !rows.length) {
    return {
      ok: false,
      error: account ? "Nothing to import." : MISSING_ACCOUNT,
    };
  }

  const dates = rows.map(({ date }) => date).sort();
  const [existing, known] = await Promise.all([
    prisma.entry.findMany({
      where: {
        userId,
        OR: [{ accountId }, { toAccountId: accountId }],
        date: {
          gte: fromDateKey(dates[0]),
          lte: fromDateKey(dates[dates.length - 1]),
        },
      },
      select: { date: true, amount: true, type: true, toAccountId: true },
    }),
    prisma.entry.findMany({
      where: { userId, categoryId: { not: null } },
      orderBy: { createdAt: "desc" },
      take: KNOWN_ENTRIES,
      select: { title: true, type: true, categoryId: true },
    }),
  ]);
  const counts = new Map<string, number>();
  const categories = new Map<string, string>();

  for (const entry of existing) {
    const key = toDuplicateKey(
      toDateKey(entry.date),
      Number(entry.amount),
      entry.type === "INCOME" || entry.toAccountId === accountId,
    );
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  for (const { title, type, categoryId } of known) {
    const key = `${type}:${toTitleKey(title)}`;

    if (categoryId && !categories.has(key)) {
      categories.set(key, categoryId);
    }
  }

  return {
    ok: true,
    rows: rows.map((row) => {
      const key = toDuplicateKey(row.date, row.amount, row.type === "INCOME");
      const count = counts.get(key) ?? 0;
      counts.set(key, count - 1);
      return {
        ...row,
        isDuplicate: count > 0,
        categoryId:
          categories.get(`${row.type}:${toTitleKey(row.title)}`) ?? null,
      };
    }),
  };
}

function describe({ date, title, amount, type }: EntryInput) {
  return `${date}  ${type === "INCOME" ? "+" : "−"}${formatMoney(amount)}  ${title}`;
}

export async function importEntries(
  userId: string,
  accountId: string,
  name: string,
  rows: ImportRow[],
  isRecord: boolean,
): Promise<ImportResult> {
  const [account, categories] = await Promise.all([
    prisma.moneyAccount.findFirst({
      where: { id: accountId, userId },
      select: { id: true },
    }),
    prisma.category.findMany({
      where: { userId },
      select: { id: true, type: true },
    }),
  ]);

  if (!account) {
    return { ok: false, error: MISSING_ACCOUNT };
  }

  const entries: EntryInput[] = [];

  for (const row of rows) {
    const parsed = parseEntryInput({
      ...row,
      accountId,
      isRecord,
      categoryId: categories.some(
        ({ id, type }) => id === row.categoryId && type === row.type,
      )
        ? row.categoryId
        : null,
    });

    if (!parsed.ok) {
      return parsed;
    }

    entries.push(parsed.value);
  }

  if (!entries.length) {
    return { ok: false, error: "Pick at least one row." };
  }

  const batch = await prisma.importBatch.create({
    data: {
      userId,
      name,
      entries: {
        createMany: {
          data: entries.map((entry) => ({
            userId,
            type: entry.type,
            title: entry.title || "Imported",
            amount: entry.amount,
            myShare: entry.amount,
            isRecord,
            date: fromDateKey(entry.date),
            accountId,
            categoryId: entry.categoryId,
          })),
        },
      },
    },
    select: { id: true },
  });
  await recordEvent(userId, {
    action: "CREATE",
    area: "IMPORT",
    itemId: batch.id,
    title: `of ${entries.length} entries from ${name}`,
    changes: [
      ...(isRecord
        ? [{ field: "Just a record", before: null, after: "Yes" }]
        : []),
      { field: "Entries", before: null, after: entries.map(describe) },
    ],
  });
  return { ok: true, id: batch.id, count: entries.length };
}

export async function listImports(userId: string): Promise<ImportBatchView[]> {
  const batches = await prisma.importBatch.findMany({
    where: { userId, entries: { some: {} } },
    include: { _count: { select: { entries: true } } },
    orderBy: { createdAt: "desc" },
  });

  return batches.map(({ id, name, createdAt, _count }) => ({
    id,
    name,
    count: _count.entries,
    createdAt: createdAt.toISOString(),
  }));
}

export async function undoImport(
  userId: string,
  id: string,
): Promise<ActionResult> {
  const batch = await prisma.importBatch.findFirst({
    where: { id, userId },
    include: { entries: { orderBy: { date: "asc" } } },
  });

  if (!batch) {
    return { ok: false, error: "That import was already removed." };
  }

  const ids = batch.entries.map((entry) => entry.id);
  await prisma.$transaction([
    prisma.attachment.updateMany({
      where: { userId, entryId: { in: ids } },
      data: { entryId: null, detachedAt: new Date() },
    }),
    prisma.entry.deleteMany({ where: { userId, importId: id } }),
    prisma.importBatch.delete({ where: { id } }),
  ]);
  await recordEvent(userId, {
    action: "DELETE",
    area: "IMPORT",
    itemId: id,
    title: `of ${ids.length} entries from ${batch.name}`,
    changes: [
      {
        field: "Entries",
        before: batch.entries.map((entry) =>
          [
            toDateKey(entry.date),
            `${entry.type === "INCOME" ? "+" : "−"}${formatMoney(Number(entry.amount))}`,
            entry.title,
          ].join("  "),
        ),
        after: null,
      },
    ],
  });
  return { ok: true };
}
