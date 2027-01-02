"use server";

import { revalidatePath } from "next/cache";

import {
  IMPORT_MAX_ROWS,
  IMPORT_NAME_LENGTH,
} from "@/constants/data/data.constants";
import { ENTRY_LIMITS } from "@/constants/entry/entry.constants";
import { parseDateKey } from "@/lib/date/date";
import { parseAmount, parseId, parseText, toFields } from "@/lib/input/input";
import { requireUser } from "@/services/auth/session.service";
import {
  importEntries,
  previewImport,
  undoImport,
} from "@/services/data/import.service";
import type { ActionResult } from "@/types/action/action.types";
import type {
  ImportPreview,
  ImportResult,
  ImportRow,
} from "@/types/data/data.types";

function parseRows(accountId: string, value: unknown): ImportRow[] {
  return Array.isArray(value)
    ? value.slice(0, IMPORT_MAX_ROWS).flatMap((item) => {
        const fields = toFields(item);
        const date = parseDateKey(fields.date);
        const amount = parseAmount(fields.amount);
        return date && amount
          ? {
              date,
              time: null,
              amount,
              title: parseText(fields.title, ENTRY_LIMITS.title),
              type: fields.type === "INCOME" ? "INCOME" : "EXPENSE",
              accountId,
              toAccountId: null,
              categoryId: parseId(fields.categoryId),
              description: "",
              tags: [],
            }
          : [];
      })
    : [];
}

export async function previewImportAction(
  accountId: string,
  rows: unknown,
): Promise<ImportPreview> {
  const user = await requireUser();
  return previewImport(user.id, parseRows(String(accountId), rows));
}

export async function importEntriesAction(
  accountId: string,
  name: string,
  rows: unknown,
  isRecord: boolean,
): Promise<ImportResult> {
  const user = await requireUser();
  const result = await importEntries(
    user.id,
    parseText(name, IMPORT_NAME_LENGTH) || "a file",
    parseRows(String(accountId), rows),
    isRecord === true,
  );
  revalidatePath("/", "layout");
  return result;
}

export async function undoImportAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const result = await undoImport(user.id, String(id));
  revalidatePath("/", "layout");
  return result;
}
