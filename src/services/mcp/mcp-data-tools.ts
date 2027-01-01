import "server-only";

import { z } from "zod";

import {
  ATTACHMENT_KIND_LENGTH,
  ATTACHMENT_KINDS,
  ATTACHMENT_NAME_LENGTH,
} from "@/constants/attachment/attachment.constants";
import {
  IMPORT_MAX_ROWS,
  IMPORT_NAME_LENGTH,
} from "@/constants/data/data.constants";
import { ENTRY_LIMITS } from "@/constants/entry/entry.constants";
import {
  amountSchema,
  dateSchema,
  defineTool,
  idSchema,
  McpFile,
  McpToolError,
  pick,
  referenceSchema,
  toPaise,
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
    description:
      "Add up to 500 expenses and income rows to one account in one go, for example from a statement or a list of past transactions. Rows already in that account on the same date with the same amount are skipped. undo_import removes them all.",
    kind: "add",
    input: z.strictObject({
      account: referenceSchema,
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
      entries: z
        .array(
          z.strictObject({
            date: dateSchema,
            amount: amountSchema,
            title: z.string().min(1).max(ENTRY_LIMITS.title),
            type: z.enum(["EXPENSE", "INCOME"]).default("EXPENSE"),
            category: referenceSchema
              .optional()
              .describe("Left out, it is guessed from similar past entries"),
          }),
        )
        .min(1)
        .max(IMPORT_MAX_ROWS),
    }),
    run: async (userId, input) => {
      const [accounts, categories] = await Promise.all([
        getAccounts(userId),
        getCategories(userId),
      ]);
      const account = pick(accounts, input.account, "account");
      const rows = input.entries.map(({ category, amount, type, ...row }) => ({
        ...row,
        type,
        amount: toPaise(amount),
        categoryId: category
          ? pick(
              categories.filter((option) => option.type === type),
              category,
              `${type.toLowerCase()} category`,
            ).id
          : null,
      }));
      const preview = unwrap(await previewImport(userId, account.id, rows));
      const picked = preview.rows
        .map((row, index) => ({
          ...row,
          categoryId: rows[index].categoryId ?? row.categoryId,
        }))
        .filter((row) => !input.skip_duplicates || !row.isDuplicate);
      const skipped = rows.length - picked.length;

      if (!picked.length) {
        return { added: 0, skipped_duplicates: skipped };
      }

      const { id, count } = unwrap(
        await importEntries(
          userId,
          account.id,
          input.name,
          picked,
          input.just_a_record,
        ),
      );
      return { import_id: id, added: count, skipped_duplicates: skipped };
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
