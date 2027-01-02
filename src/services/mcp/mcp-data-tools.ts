import "server-only";

import { z } from "zod";

import {
  ATTACHMENT_KIND_LENGTH,
  ATTACHMENT_KINDS,
  ATTACHMENT_NAME_LENGTH,
} from "@/constants/attachment/attachment.constants";
import {
  IMPORT_CSV_COLUMNS,
  IMPORT_CSV_MAX_CHARACTERS,
  IMPORT_CSV_MAX_ROWS,
  IMPORT_MAX_ROWS,
  IMPORT_NAME_LENGTH,
} from "@/constants/data/data.constants";
import {
  importEntrySchema,
  mapRows,
  readImportCsv,
} from "@/lib/mcp/mcp-import";
import {
  defineTool,
  idSchema,
  McpFile,
  McpToolError,
  pick,
  referenceSchema,
  toPaise,
  toRupees,
  unwrap,
} from "@/lib/mcp/mcp-tool";
import { getAccounts } from "@/services/account/account.service";
import {
  canStoreAttachments,
  getAttachmentFile,
} from "@/services/attachment/attachment-storage";
import {
  addAttachment,
  attachToEntry,
  findAttachment,
  updateAttachment,
} from "@/services/attachment/attachment.service";
import { getCategories } from "@/services/category/category.service";
import {
  exportEntriesCsv,
  exportEverything,
} from "@/services/data/export.service";
import {
  importEntries,
  listImports,
  previewImport,
  undoImport,
} from "@/services/data/import.service";
import {
  disconnectMcpClient,
  getMcpConnections,
} from "@/services/mcp/mcp-connection.service";
import {
  getNotificationChoices,
  listNotifications,
  markNotificationsRead,
  saveNotificationChoices,
} from "@/services/notification/notification.service";
import type { ImportPreviewRow } from "@/types/data/data.types";

const FILE_CHARACTERS = 4_000_000;

const kindSchema = z
  .string()
  .min(1)
  .max(ATTACHMENT_KIND_LENGTH)
  .describe(`${ATTACHMENT_KINDS.join(", ")}, or anything else`);

export const DATA_TOOLS = [
  defineTool({
    name: "import_entries",
    title: "Add many entries",
    description: `Add many expenses, income rows and transfers in one go, for example from a statement or a list of past transactions. Send either content, which is CSV text (up to ${IMPORT_CSV_MAX_ROWS} rows, shortest for long lists) or entries (up to ${IMPORT_MAX_ROWS}). Each row can have its own account, note and tags. If any row is wrong, nothing is added and every problem is listed. Rows already in that account on the same date with the same amount are skipped and listed. undo_import removes them all.`,
    kind: "add",
    input: z.strictObject({
      account: referenceSchema
        .optional()
        .describe("Used for rows that don't name their own account"),
      name: z
        .string()
        .min(1)
        .max(IMPORT_NAME_LENGTH)
        .describe("What this is, like HDFC December"),
      just_a_record: z
        .boolean()
        .default(false)
        .describe(
          "true keeps them in the log only, so balances, budgets and analytics don't change",
        ),
      skip_duplicates: z.boolean().default(true),
      content: z
        .string()
        .min(1)
        .max(IMPORT_CSV_MAX_CHARACTERS)
        .optional()
        .describe(
          `CSV text with a header row. Columns, in any order: ${IMPORT_CSV_COLUMNS.join(", ")}. date, amount and title are needed. They mean the same as in entries. Separate tags with ; and put double quotes around text that has a comma`,
        ),
      csv: z
        .string()
        .min(1)
        .max(IMPORT_CSV_MAX_CHARACTERS)
        .optional()
        .describe("The old name for content. Use content instead"),
      entries: z
        .array(importEntrySchema)
        .min(1)
        .max(IMPORT_MAX_ROWS)
        .optional(),
    }),
    run: async (userId, input) => {
      const sources = [input.content, input.csv, input.entries];

      if (sources.filter((source) => source !== undefined).length !== 1) {
        throw new McpToolError("Send either content or entries, not both.");
      }

      const [accounts, categories] = await Promise.all([
        getAccounts(userId),
        getCategories(userId),
      ]);
      const fallback = input.account
        ? pick(accounts, input.account, "account")
        : null;
      const entries =
        input.entries ?? readImportCsv(input.content ?? input.csv ?? "");
      const rows = mapRows(entries, (entry) => {
        const { type, category } = entry;
        const isTransfer = type === "TRANSFER";
        const account = entry.account
          ? pick(accounts, entry.account, "account")
          : fallback;
        const toAccount = entry.to_account
          ? pick(accounts, entry.to_account, "account")
          : null;

        if (!account) {
          throw new McpToolError("Needs an account.");
        }

        if (isTransfer !== (toAccount !== null)) {
          throw new McpToolError(
            isTransfer
              ? "A transfer needs to_account."
              : "to_account is only for the type TRANSFER.",
          );
        }

        if (toAccount?.id === account.id) {
          throw new McpToolError("A transfer needs two different accounts.");
        }

        if (isTransfer && category) {
          throw new McpToolError("A transfer can't have a category.");
        }

        return {
          type,
          date: entry.date,
          time: entry.time ?? null,
          title: entry.title,
          amount: toPaise(entry.amount),
          accountId: account.id,
          toAccountId: toAccount?.id ?? null,
          categoryId: category
            ? pick(
                categories.filter((option) => option.type === type),
                category,
                `${type.toLowerCase()} category`,
              ).id
            : null,
          description: entry.note ?? "",
          tags: entry.tags ?? [],
        };
      });
      const preview = unwrap(await previewImport(userId, rows));
      const isSkipped = (row: ImportPreviewRow) =>
        input.skip_duplicates && row.isDuplicate;
      const picked = preview.rows.filter((row) => !isSkipped(row));
      const skipped = preview.rows.flatMap((row, index) =>
        isSkipped(row)
          ? [
              {
                row: index + 1,
                date: row.date,
                title: row.title,
                amount: toRupees(row.amount),
              },
            ]
          : [],
      );
      const result = { skipped_duplicates: skipped.length, skipped };

      if (!picked.length) {
        return { added: 0, ...result };
      }

      const { id, count } = unwrap(
        await importEntries(userId, input.name, picked, input.just_a_record),
      );
      return { import_id: id, added: count, ...result };
    },
  }),
  defineTool({
    name: "list_imports",
    title: "List past imports",
    description: "Statements and lists added in one go, newest first.",
    kind: "read",
    input: z.strictObject({}),
    run: async (userId) => ({ imports: await listImports(userId) }),
  }),
  defineTool({
    name: "undo_import",
    title: "Remove an import",
    description:
      "Delete every entry that came from one import. This can't be restored.",
    kind: "remove",
    input: z.strictObject({ import_id: idSchema }),
    run: async (userId, { import_id }) => {
      unwrap(await undoImport(userId, import_id));
      return { removed: import_id };
    },
  }),
  defineTool({
    name: "export_data",
    title: "Export data",
    description:
      "ENTRIES_CSV gives every entry as a spreadsheet. EVERYTHING_JSON gives a full backup and can be very long.",
    kind: "read",
    input: z.strictObject({
      format: z.enum(["ENTRIES_CSV", "EVERYTHING_JSON"]).default("ENTRIES_CSV"),
    }),
    run: async (userId, { format }) =>
      new McpFile({
        type: "text",
        text:
          format === "ENTRIES_CSV"
            ? await exportEntriesCsv(userId)
            : await exportEverything(userId),
      }),
  }),
  defineTool({
    name: "add_attachment",
    title: "Attach a file",
    description:
      "Attach a JPEG, PNG, WebP or PDF up to about 3 MB to an entry. Send the file as base64.",
    kind: "add",
    input: z.strictObject({
      entry_id: idSchema,
      file_name: z.string().min(1).max(ATTACHMENT_NAME_LENGTH),
      base64: z.string().min(1).max(FILE_CHARACTERS),
      type: kindSchema.default(ATTACHMENT_KINDS[0]),
    }),
    run: async (userId, { entry_id, file_name, base64, type }) => {
      if (!canStoreAttachments) {
        throw new McpToolError("Attachments aren't set up.");
      }

      const { attachment } = unwrap(
        await addAttachment(
          userId,
          new File([Buffer.from(base64, "base64")], file_name),
        ),
      );
      unwrap(
        await attachToEntry(userId, entry_id, {
          id: attachment.id,
          kind: type,
        }),
      );
      return { id: attachment.id, name: attachment.name, type };
    },
  }),
  defineTool({
    name: "get_attachment",
    title: "Open an attachment",
    description:
      "Look at a photo or PDF attached to an entry. Its id is in get_entry.",
    kind: "read",
    input: z.strictObject({ id: idSchema }),
    run: async (userId, { id }) => {
      const attachment = await findAttachment(userId, id);

      if (!attachment) {
        throw new McpToolError("That attachment no longer exists.");
      }

      const data = Buffer.from(await getAttachmentFile(userId, id)).toString(
        "base64",
      );

      return new McpFile(
        attachment.type.startsWith("image/")
          ? { type: "image", data, mimeType: attachment.type }
          : {
              type: "resource",
              resource: {
                uri: `attachment://${id}`,
                mimeType: attachment.type,
                blob: data,
              },
            },
      );
    },
  }),
  defineTool({
    name: "update_attachment",
    title: "Change an attachment's type",
    description: "Say what an attachment is, like Warranty.",
    kind: "change",
    input: z.strictObject({ id: idSchema, type: kindSchema }),
    run: async (userId, { id, type }) => {
      unwrap(await updateAttachment(userId, id, { kind: type }));
      return { id, type };
    },
  }),
  defineTool({
    name: "remove_attachment",
    title: "Remove an attachment",
    description:
      "Take a file off an entry. The file is deleted for good after 30 days.",
    kind: "remove",
    input: z.strictObject({ id: idSchema }),
    run: async (userId, { id }) => {
      unwrap(await updateAttachment(userId, id, { entryId: null }));
      return { removed: id };
    },
  }),
  defineTool({
    name: "list_notifications",
    title: "List notifications",
    description:
      "Budget warnings, bills and card reminders, and which kinds are on.",
    kind: "read",
    input: z.strictObject({}),
    run: async (userId) => {
      const [notifications, kinds] = await Promise.all([
        listNotifications(userId),
        getNotificationChoices(userId),
      ]);
      return {
        kinds,
        notifications: notifications.map(
          ({ title, body, isUnread, createdAt }) => ({
            title,
            body,
            unread: isUnread,
            at: createdAt,
          }),
        ),
      };
    },
  }),
  defineTool({
    name: "update_notifications",
    title: "Change notifications",
    description:
      "Turn kinds of notification on or off, or mark everything as read.",
    kind: "change",
    input: z.strictObject({
      budgets: z.boolean().optional(),
      bills: z.boolean().optional(),
      cards: z.boolean().optional(),
      mark_all_read: z.boolean().default(false),
    }),
    run: async (userId, { mark_all_read, ...changes }) => {
      const current = await getNotificationChoices(userId);
      const choices = {
        budgets: changes.budgets ?? current.budgets,
        bills: changes.bills ?? current.bills,
        cards: changes.cards ?? current.cards,
      };
      await saveNotificationChoices(userId, choices);

      if (mark_all_read) {
        await markNotificationsRead(userId);
      }

      return { kinds: choices, marked_read: mark_all_read };
    },
  }),
  defineTool({
    name: "list_connections",
    title: "List connected apps",
    description: "Apps that can use this tracker, and what each can do.",
    kind: "read",
    input: z.strictObject({}),
    run: async (userId) => ({ apps: await getMcpConnections(userId) }),
  }),
  defineTool({
    name: "disconnect_app",
    title: "Disconnect an app",
    description:
      "Remove an app's access right away. Disconnecting this app ends the conversation's access too.",
    kind: "remove",
    input: z.strictObject({ app: referenceSchema.max(300) }),
    run: async (userId, { app }) => {
      const connections = await getMcpConnections(userId);
      const { id } = pick(
        connections.map(({ clientId, name }) => ({ id: clientId, name })),
        app,
        "connected app",
      );
      await disconnectMcpClient(userId, id);
      return { disconnected: app };
    },
  }),
];
