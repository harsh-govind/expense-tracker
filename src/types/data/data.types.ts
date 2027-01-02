import type { AccountView } from "@/types/account/account.types";
import type { CategoryView } from "@/types/category/category.types";
import type { EntryTypeName } from "@/types/entry/entry.types";

export interface CsvColumns {
  date: number | null;
  title: number | null;
  debit: number | null;
  credit: number | null;
  amount: number | null;
  direction: number | null;
}

export interface CsvTable {
  header: string[];
  rows: string[][];
}

export interface StatementRow {
  date: string;
  title: string;
  amount: number;
  type: "EXPENSE" | "INCOME";
}

export interface ImportRow extends Omit<StatementRow, "type"> {
  time: string | null;
  type: EntryTypeName;
  accountId: string;
  toAccountId: string | null;
  categoryId: string | null;
  description: string;
  tags: string[];
}

export interface ImportPreviewRow extends ImportRow {
  isDuplicate: boolean;
}

export type ImportPreview =
  | { ok: true; rows: ImportPreviewRow[] }
  | { ok: false; error: string };

export type ImportResult =
  | { ok: true; id: string; count: number }
  | { ok: false; error: string };

export interface ImportBatchView {
  id: string;
  name: string;
  count: number;
  createdAt: string;
}

export interface DataManagerProps {
  accounts: AccountView[];
  categories: CategoryView[];
  batches: ImportBatchView[];
}

export interface ImportFormProps {
  accounts: AccountView[];
  categories: CategoryView[];
}

export interface ImportReviewProps {
  rows: (ImportPreviewRow & { isPicked: boolean })[];
  categories: CategoryView[];
  onChange: (
    index: number,
    change: { isPicked?: boolean; categoryId?: string | null },
  ) => void;
}

export interface ExportRouteContext {
  params: Promise<{ format: string }>;
}

export interface PdfLine {
  startsBlock?: boolean;
  cells: { text: string; x: number }[];
}

export interface BackupResult {
  ok: true;
  added: string[];
}
