import type { CsvColumns } from "@/types/data/data.types";

export const IMPORT_MAX_ROWS = 500;

export const IMPORT_CSV_MAX_ROWS = 2000;

export const IMPORT_CSV_MAX_CHARACTERS = 2_000_000;

export const IMPORT_MAX_PROBLEMS = 20;

export const IMPORT_CSV_COLUMNS = [
  "date",
  "time",
  "amount",
  "title",
  "type",
  "account",
  "to_account",
  "category",
  "note",
  "tags",
];

export const IMPORT_MAX_BYTES = 10 * 1024 * 1024;

export const BACKUP_MAX_BYTES = 20 * 1024 * 1024;

export const IMPORT_NAME_LENGTH = 80;

export const CSV_COLUMNS: {
  key: keyof CsvColumns;
  label: string;
  pattern: RegExp;
}[] = [
  { key: "date", label: "Date", pattern: /date|^dt$/i },
  {
    key: "title",
    label: "Description",
    pattern:
      /narration|description|particular|details|remark|merchant|title|payee/i,
  },
  {
    key: "debit",
    label: "Money out",
    pattern: /withdraw|debit|paid out|money out|^dr\b/i,
  },
  {
    key: "credit",
    label: "Money in",
    pattern: /deposit|credit|paid in|money in|^cr\b/i,
  },
  { key: "amount", label: "Amount", pattern: /amount|amt/i },
  {
    key: "direction",
    label: "Debit or credit",
    pattern: /^(type|dr\s*\/\s*cr|cr\s*\/\s*dr|debit\s*\/\s*credit)$/i,
  },
];
