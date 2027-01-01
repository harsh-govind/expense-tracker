import { CSV_COLUMNS } from "@/constants/data/data.constants";
import { ENTRY_LIMITS } from "@/constants/entry/entry.constants";
import { parseDateKey } from "@/lib/date/date";
import { parseMoney } from "@/lib/money/money";
import type {
  CsvColumns,
  CsvTable,
  StatementRow,
} from "@/types/data/data.types";

const MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

function toKey(year: string, month: number, day: string) {
  const fullYear = year.length === 2 ? `20${year}` : year;
  return parseDateKey(
    `${fullYear}-${String(month).padStart(2, "0")}-${day.padStart(2, "0")}`,
  );
}

export function parseStatementDate(text: string) {
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(text);

  if (iso) {
    return toKey(iso[1], Number(iso[2]), iso[3]);
  }

  const numeric = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/.exec(text);

  if (numeric) {
    return toKey(numeric[3], Number(numeric[2]), numeric[1]);
  }

  const named = /^(\d{1,2})[-/ ]([a-z]{3})[a-z]*[-/, ]+(\d{4}|\d{2})(?!\d)/i.exec(
    text,
  );
  const month = named ? MONTHS.indexOf(named[2].toLowerCase()) : -1;
  return named && month >= 0 ? toKey(named[3], month + 1, named[1]) : null;
}

function parseSigned(text: string) {
  const isNegative = /^\s*[-−(]/.test(text) || /\bdr\b\.?\s*$/i.test(text);
  const isCredit = /\bcr\b\.?\s*$/i.test(text);
  const amount = parseMoney(
    text
      .replace(/₹|rs\.?|inr|\b(cr|dr)\b\.?/gi, "")
      .replace(/[-−()+]/g, "")
      .trim(),
  );
  return amount ? { amount, isNegative, isCredit } : null;
}

export function detectColumns(header: string[]): CsvColumns {
  const columns: CsvColumns = {
    date: null,
    title: null,
    debit: null,
    credit: null,
    amount: null,
    direction: null,
  };
  const used = new Set<number>();
  const order = [
    "direction",
    "date",
    "title",
    "debit",
    "credit",
    "amount",
  ] as const;

  for (const key of order) {
    const pattern = CSV_COLUMNS.find((column) => column.key === key)?.pattern;
    const index = header.findIndex(
      (cell, position) => !used.has(position) && pattern?.test(cell),
    );

    if (index >= 0) {
      columns[key] = index;
      used.add(index);
    }
  }

  return columns;
}

export function readStatement(
  { rows }: CsvTable,
  columns: CsvColumns,
): { rows: StatementRow[]; skipped: number } {
  const result: StatementRow[] = [];
  let skipped = 0;
  const hasMinus = rows.some((cells) =>
    /^\s*[-−(]/.test(
      columns.amount === null ? "" : (cells[columns.amount] ?? ""),
    ),
  );

  for (const cells of rows) {
    const read = (key: keyof CsvColumns) => {
      const index = columns[key];
      return index === null ? "" : (cells[index] ?? "");
    };
    const date = parseStatementDate(read("date"));
    const debit = parseSigned(read("debit"));
    const credit = parseSigned(read("credit"));
    const single = debit || credit ? null : parseSigned(read("amount"));
    const direction = read("direction");
    const amount = debit?.amount ?? credit?.amount ?? single?.amount;

    if (!date || !amount) {
      skipped += 1;
      continue;
    }

    const isIncome = single
      ? direction
        ? /^(c|deposit|in)/i.test(direction)
        : single.isCredit || (!single.isNegative && hasMinus)
      : !debit;

    result.push({
      date,
      amount,
      title:
        read("title").replace(/\s+/g, " ").slice(0, ENTRY_LIMITS.title) ||
        (isIncome ? "Money in" : "Money out"),
      type: isIncome ? "INCOME" : "EXPENSE",
    });
  }

  return { rows: result, skipped };
}
