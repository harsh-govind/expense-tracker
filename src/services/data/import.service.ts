import "server-only";

import { randomUUID } from "node:crypto";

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
} from "@/types/data/data.types";
import type { EntryInput, EntryTypeName } from "@/types/entry/entry.types";

const KNOWN_ENTRIES = 3000;

const MISSING_ACCOUNT = "That account no longer exists.";

type ImportSides = Pick<EntryInput, "type" | "accountId" | "toAccountId">;

function toTitleKey(title: string) {
  return title
    .toLowerCase()
    .replace(/[\d@._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function toDuplicateKeys(
  { type, accountId, toAccountId }: ImportSides,
  date: string,
  amount: number,
) {
  return [
    ...(accountId
      ? [`${accountId}:${date}:${amount}:${type === "INCOME"}`]
      : []),
    ...(toAccountId ? [`${toAccountId}:${date}:${amount}:true`] : []),
  ];
}

async function hasEveryAccount(userId: string, rows: ImportSides[]) {
  const ids = [
    ...new Set(
      rows
        .flatMap(({ accountId, toAccountId }) => [accountId, toAccountId])
        .filter((id) => id !== null),
    ),
  ];
  const count = await prisma.moneyAccount.count({
    where: { userId, id: { in: ids } },
  });
  return count === ids.length;
}

export async function previewImport(
  userId: string,
  rows: ImportRow[],
): Promise<ImportPreview> {
  if (!rows.length) {
    return { ok: false, error: "Nothing to import." };
  }

  if (!(await hasEveryAccount(userId, rows))) {
    return { ok: false, error: MISSING_ACCOUNT };
  }

  const dates = rows.map(({ date }) => date).sort();
  const [existing, known] = await Promise.all([
    prisma.entry.findMany({
      where: {
        userId,
        date: {
          gte: fromDateKey(dates[0]),
          lte: fromDateKey(dates[dates.length - 1]),
        },
      },
      select: {
        date: true,
        amount: true,
        type: true,
        accountId: true,
        toAccountId: true,
      },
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
    for (const key of toDuplicateKeys(
      entry,
      toDateKey(entry.date),
      Number(entry.amount),
    )) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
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
      const keys = toDuplicateKeys(row, row.date, row.amount);
      const isDuplicate = keys.some((key) => (counts.get(key) ?? 0) > 0);

      for (const key of keys) {
        counts.set(key, (counts.get(key) ?? 0) - 1);
      }

      return {
        ...row,
        isDuplicate,
        categoryId:
          row.categoryId ??
          categories.get(`${row.type}:${toTitleKey(row.title)}`) ??
          null,
      };
    }),
  };
}

function describe(
  type: EntryTypeName,
  date: string,
  amount: number,
  title: string,
) {
  const sign = { INCOME: "+", EXPENSE: "−", TRANSFER: "" }[type];
  return `${date}  ${sign}${formatMoney(amount)}  ${title}`;
}

export async function importEntries(
  userId: string,
  name: string,
  rows: ImportRow[],
  isRecord: boolean,
): Promise<ImportResult> {
  const [hasAccounts, categories] = await Promise.all([
    hasEveryAccount(userId, rows),
    prisma.category.findMany({
      where: { userId },
      select: { id: true, type: true },
    }),
  ]);

  if (!hasAccounts) {
    return { ok: false, error: MISSING_ACCOUNT };
  }

  const entries: (EntryInput & { id: string })[] = [];
  const entryIdsByTag = new Map<string, string[]>();

  for (const row of rows) {
    const parsed = parseEntryInput({
      ...row,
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

    const id = randomUUID();
    entries.push({
      ...parsed.value,
      id,
      title: parsed.value.title || "Imported",
    });

    for (const tag of parsed.value.tags) {
      entryIdsByTag.set(tag, [...(entryIdsByTag.get(tag) ?? []), id]);
    }
  }

  if (!entries.length) {
    return { ok: false, error: "Pick at least one row." };
  }

  const batchId = randomUUID();
  await prisma.$transaction([
    prisma.importBatch.create({
      data: {
        id: batchId,
        userId,
        name,
        entries: {
          createMany: {
            data: entries.map((entry) => ({
              id: entry.id,
              userId,
              type: entry.type,
              title: entry.title,
              description: entry.description,
              amount: entry.amount,
              myShare: entry.amount,
              isRecord,
              date: fromDateKey(entry.date),
              time: entry.time,
              accountId: entry.accountId,
              toAccountId: entry.toAccountId,
              categoryId: entry.categoryId,
            })),
          },
        },
      },
    }),
    ...Array.from(entryIdsByTag, ([tag, ids]) => {
      const connect = ids.map((id) => ({ id }));
      return prisma.tag.upsert({
        where: { userId_name: { userId, name: tag } },
        create: { userId, name: tag, entries: { connect } },
        update: { entries: { connect } },
      });
    }),
  ]);
  await recordEvent(userId, {
    action: "CREATE",
    area: "IMPORT",
    itemId: batchId,
    title: `of ${entries.length} entries from ${name}`,
    changes: [
      ...(isRecord
        ? [{ field: "Just a record", before: null, after: "Yes" }]
        : []),
      {
        field: "Entries",
        before: null,
        after: entries.map(({ type, date, amount, title }) =>
          describe(type, date, amount, title),
        ),
      },
    ],
  });
  return { ok: true, id: batchId, count: entries.length };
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
        before: batch.entries.map(({ type, date, amount, title }) =>
          describe(type, toDateKey(date), Number(amount), title),
        ),
        after: null,
      },
    ],
  });
  return { ok: true };
}
