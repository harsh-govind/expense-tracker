import { z } from "zod";

import { TAG_NAME_LENGTH } from "@/constants/category/category.constants";
import {
  IMPORT_CSV_COLUMNS,
  IMPORT_CSV_MAX_ROWS,
  IMPORT_MAX_PROBLEMS,
} from "@/constants/data/data.constants";
import { ENTRY_LIMITS, ENTRY_TYPES } from "@/constants/entry/entry.constants";
import { parseCsv } from "@/lib/data/csv";
import {
  amountSchema,
  dateSchema,
  McpToolError,
  referenceSchema,
  timeSchema,
  toRupees,
} from "@/lib/mcp/mcp-tool";
import { parseMoney } from "@/lib/money/money";

export const importEntrySchema = z.strictObject({
  date: dateSchema,
  time: timeSchema.optional(),
  amount: amountSchema,
  title: z.string().min(1).max(ENTRY_LIMITS.title),
  type: z.enum(ENTRY_TYPES.map(({ value }) => value)).default("EXPENSE"),
  account: referenceSchema
    .optional()
    .describe(
      "Paid from, received in, or transferred from. Left out, the import's account is used",
    ),
  to_account: referenceSchema
    .optional()
    .describe("Only for transfers: where the money goes, like a card being paid"),
  category: referenceSchema
    .optional()
    .describe(
      "Left out, it is guessed from similar past entries. Transfers have none",
    ),
  note: z.string().max(ENTRY_LIMITS.description).optional(),
  tags: z
    .array(z.string().min(1).max(TAG_NAME_LENGTH))
    .max(ENTRY_LIMITS.tags)
    .optional()
    .describe("New ones are created"),
});

export type ImportEntry = z.infer<typeof importEntrySchema>;

export function mapRows<Item, Result>(
  items: Item[],
  convert: (item: Item) => Result,
): Result[] {
  const problems = new Map<string, number[]>();
  const results: Result[] = [];

  items.forEach((item, index) => {
    try {
      results.push(convert(item));
    } catch (error) {
      if (!(error instanceof McpToolError)) {
        throw error;
      }

      problems.set(error.message, [
        ...(problems.get(error.message) ?? []),
        index + 1,
      ]);
    }
  });

  if (problems.size) {
    const lines = Array.from(
      problems,
      ([message, rows]) =>
        `${rows.length === 1 ? "Row" : "Rows"} ${rows.join(", ")}: ${message}`,
    );
    const hidden = lines.length - IMPORT_MAX_PROBLEMS;
    throw new McpToolError(
      [
        "Nothing was added. Row 1 is the first entry.",
        ...lines.slice(0, IMPORT_MAX_PROBLEMS),
        ...(hidden > 0 ? [`And ${hidden} more problems.`] : []),
      ].join("\n"),
    );
  }

  return results;
}

function toColumn(name: string) {
  return name.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

export function readImportCsv(text: string): ImportEntry[] {
  const table = parseCsv(text);
  const columns = table?.header.map(toColumn) ?? [];
  const unknown = columns.filter((name) => !IMPORT_CSV_COLUMNS.includes(name));
  const missing = ["date", "amount", "title"].filter(
    (name) => !columns.includes(name),
  );

  if (!table || missing.length) {
    throw new McpToolError(
      "The CSV needs a header row with at least date, amount and title.",
    );
  }

  if (unknown.length || new Set(columns).size !== columns.length) {
    throw new McpToolError(
      `Use each of these columns at most once, and no others: ${IMPORT_CSV_COLUMNS.join(", ")}.${unknown.length ? ` Not known: ${unknown.map((name) => name || "a blank name").join(", ")}.` : ""}`,
    );
  }

  if (!table.rows.length || table.rows.length > IMPORT_CSV_MAX_ROWS) {
    throw new McpToolError(
      `Send 1 to ${IMPORT_CSV_MAX_ROWS} rows at a time. This has ${table.rows.length}.`,
    );
  }

  return mapRows(table.rows, (cells) => {
    if (cells.length > columns.length) {
      throw new McpToolError(
        "More cells than columns. Put double quotes around text that has a comma.",
      );
    }

    const fields: Record<string, string> = Object.fromEntries(
      columns.flatMap((name, index) =>
        cells[index] ? [[name, cells[index]]] : [],
      ),
    );
    const amount = parseMoney((fields.amount ?? "").replace(/^₹/, ""));

    if (!amount) {
      throw new McpToolError(
        "amount: must be rupees above 0, like 250.5. Use type for the direction, not a minus",
      );
    }

    const parsed = importEntrySchema.safeParse({
      ...fields,
      amount: toRupees(amount),
      type: fields.type?.toUpperCase(),
      tags: (fields.tags ?? "")
        .split(/[,;|]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
    });

    if (!parsed.success) {
      throw new McpToolError(
        parsed.error.issues
          .map(({ path, message }) => `${String(path[0])}: ${message}`)
          .join("; "),
      );
    }

    return parsed.data;
  });
}
