import "server-only";

import { z } from "zod";

import {
  ENTRY_LIMITS,
  ENTRY_TYPES,
  SPLIT_MODES,
} from "@/constants/entry/entry.constants";
import { MCP_ME } from "@/constants/mcp/mcp.constants";
import { parseEntryFilters, parseEntryInput } from "@/lib/entry/entry-input";
import {
  amountSchema,
  dateSchema,
  defineTool,
  idSchema,
  McpToolError,
  pick,
  referenceSchema,
  toPaise,
  toRupees,
  unwrap,
} from "@/lib/mcp/mcp-tool";
import { getBudgetAlerts } from "@/services/budget/budget.service";
import {
  getEntryDraft,
  getEntryFormOptions,
  listEntries,
  markEntries,
  removeEntry,
  saveEntry,
} from "@/services/entry/entry.service";
import type { EntryDraft, EntryFormOptions } from "@/types/entry/entry.types";

const typeSchema = z.enum(ENTRY_TYPES.map(({ value }) => value));

const splitSchema = z
  .strictObject({
    mode: z
      .enum(SPLIT_MODES.map(({ value }) => value))
      .default("EQUAL")
      .describe(
        "EQUAL ignores value. PERCENT values add up to 100. EXACT values are rupees that add up to the amount.",
      ),
    paid_by: referenceSchema
      .default(MCP_ME)
      .describe(`Who paid: a person, or "${MCP_ME}"`),
    people: z
      .array(
        z.strictObject({
          person: referenceSchema.describe(`A person, or "${MCP_ME}"`),
          value: z.number().nonnegative().optional(),
        }),
      )
      .min(1)
      .max(ENTRY_LIMITS.participants)
      .describe(
        `Everyone sharing the cost. Include "${MCP_ME}" if they share it too.`,
      ),
  })
  .describe("Only for expenses. People must exist, so add new ones first.");

const fields = {
  type: typeSchema.optional(),
  amount: amountSchema.optional(),
  title: z.string().max(ENTRY_LIMITS.title).optional(),
  note: z.string().max(ENTRY_LIMITS.description).optional(),
  date: dateSchema.optional(),
  account: referenceSchema
    .optional()
    .describe("Paid from, received in, or transferred from"),
  to_account: referenceSchema
    .optional()
    .describe("Only for transfers: where the money goes"),
  category: referenceSchema.nullable().optional(),
  tags: z
    .array(z.string().min(1).max(30))
    .max(ENTRY_LIMITS.tags)
    .optional()
    .describe("Replaces all tags. New ones are created."),
  split: splitSchema.nullable().optional(),
  just_a_record: z
    .boolean()
    .optional()
    .describe(
      "true keeps it in the log only. It never counts in balances, budgets, analytics or what people owe. Use it for past transactions the person only wants to keep.",
    ),
};

export const entrySchema = z.strictObject(fields);

export function describeEntry(entry: EntryDraft, options: EntryFormOptions) {
  const nameOf = (items: { id: string; name: string }[], id: string | null) =>
    items.find((item) => item.id === id)?.name ?? null;

  return {
    id: entry.id,
    type: entry.type,
    title: entry.title,
    note: entry.description,
    amount: toRupees(entry.amount),
    date: entry.date,
    account: nameOf(options.accounts, entry.accountId),
    to_account: nameOf(options.accounts, entry.toAccountId),
    category: nameOf(options.categories, entry.categoryId),
    tags: entry.tags,
    just_a_record: entry.isRecord,
    attachments: entry.attachments.map(({ id, name, kind }) => ({
      id,
      name,
      type: kind,
    })),
    split: entry.splitMode
      ? {
          mode: entry.splitMode,
          paid_by: nameOf(options.people, entry.paidById) ?? MCP_ME,
          people: entry.participants.map(({ personId, value }) => ({
            person: nameOf(options.people, personId) ?? MCP_ME,
            value: toRupees(value),
          })),
        }
      : null,
  };
}

export function buildEntryFields(
  entry: EntryDraft | null,
  input: z.infer<typeof entrySchema>,
  options: EntryFormOptions,
) {
  const { accounts, categories, people } = options;
  const type = input.type ?? entry?.type ?? "EXPENSE";
  const { split } = input;

  function personId(reference: string) {
    return reference.toLowerCase() === MCP_ME
      ? null
      : pick(people, reference, "person").id;
  }

  return {
    type,
    amount: input.amount ? toPaise(input.amount) : entry?.amount,
    title: input.title ?? entry?.title,
    description: input.note ?? entry?.description,
    date: input.date ?? entry?.date ?? options.today,
    accountId: input.account
      ? pick(accounts, input.account, "account").id
      : (entry?.accountId ?? options.defaultAccountId),
    toAccountId: input.to_account
      ? pick(accounts, input.to_account, "account").id
      : entry?.toAccountId,
    categoryId: input.category
      ? pick(
          categories.filter((category) => category.type === type),
          input.category,
          `${type.toLowerCase()} category`,
        ).id
      : input.category === null || (entry && entry.type !== type)
        ? null
        : entry?.categoryId,
    isRecord: input.just_a_record ?? entry?.isRecord ?? false,
    tags: input.tags ?? entry?.tags,
    paidById: split
      ? personId(split.paid_by)
      : split === null
        ? null
        : entry?.paidById,
    splitMode: split ? split.mode : split === null ? null : entry?.splitMode,
    participants: split
      ? split.people.map(({ person, value: share = 0 }) => ({
          personId: personId(person),
          value: toPaise(share),
        }))
      : split === null
        ? []
        : entry?.participants,
  };
}

async function writeEntry(
  userId: string,
  entry: EntryDraft | null,
  input: z.infer<typeof entrySchema>,
) {
  const options = await getEntryFormOptions(userId, entry);
  const { value } = unwrap(
    parseEntryInput(buildEntryFields(entry, input, options)),
  );
  const { id } = unwrap(await saveEntry(userId, entry?.id ?? null, value));
  const [saved, warnings] = await Promise.all([
    getEntryDraft(userId, id),
    value.type === "EXPENSE" ? getBudgetAlerts(userId, value) : [],
  ]);

  return {
    entry: saved ? describeEntry(saved, options) : { id },
    budget_warnings: warnings,
  };
}

async function findEntry(userId: string, id: string) {
  const entry = await getEntryDraft(userId, id);

  if (!entry) {
    throw new McpToolError("That entry no longer exists.");
  }

  return entry;
}

export const ENTRY_TOOLS = [
  defineTool({
    name: "list_entries",
    title: "List entries",
    description:
      "Search expenses, income and transfers, newest first. Filters combine. my_share is the person's own part of a split.",
    kind: "read",
    input: z.strictObject({
      query: z
        .string()
        .max(80)
        .optional()
        .describe("Searches titles, notes, categories and tags"),
      type: typeSchema.optional(),
      account: referenceSchema.optional(),
      category: referenceSchema.optional(),
      tag: referenceSchema.optional(),
      just_a_record: z
        .boolean()
        .optional()
        .describe("true for records only, false for entries that count"),
      from: dateSchema.optional(),
      to: dateSchema.optional().describe("Included. YYYY-MM-DD"),
      limit: z.int().min(1).max(200).default(50),
    }),
    run: async (userId, input) => {
      const { accounts, categories, tags } = await getEntryFormOptions(userId);
      const { entries, hasMore } = await listEntries(userId, {
        ...parseEntryFilters({ q: input.query }),
        type: input.type ?? null,
        accountId: input.account
          ? pick(accounts, input.account, "account").id
          : null,
        categoryId: input.category
          ? pick(categories, input.category, "category").id
          : null,
        tagId: input.tag
          ? pick(tags, input.tag.replace(/^#/, ""), "tag").id
          : null,
        isRecord: input.just_a_record ?? null,
        from: input.from,
        to: input.to,
        limit: input.limit,
      });

      return {
        entries: entries.map(
          ({
            id,
            type,
            title,
            date,
            amount,
            myShare,
            isRecord,
            detail,
            tags: names,
          }) => ({
            id,
            type,
            title,
            date,
            amount: toRupees(amount),
            my_share: toRupees(myShare),
            just_a_record: isRecord,
            detail,
            tags: names,
          }),
        ),
        has_more: hasMore,
      };
    },
  }),
  defineTool({
    name: "get_entry",
    title: "Get an entry",
    description: "Everything about one entry, including its note and split.",
    kind: "read",
    input: z.strictObject({ id: idSchema }),
    run: async (userId, { id }) => {
      const entry = await findEntry(userId, id);
      return describeEntry(entry, await getEntryFormOptions(userId, entry));
    },
  }),
  defineTool({
    name: "add_entry",
    title: "Add an entry",
    description:
      "Add an expense, income or transfer. The type defaults to EXPENSE, the date to today and the account to the last one used. Returns warnings for budgets that are close or over.",
    kind: "add",
    input: entrySchema.extend({ amount: amountSchema }),
    run: (userId, input) => writeEntry(userId, null, input),
  }),
  defineTool({
    name: "update_entry",
    title: "Edit an entry",
    description:
      "Change only the fields you send. Send null for category or split to remove it.",
    kind: "change",
    input: entrySchema.extend({ id: idSchema }),
    run: async (userId, { id, ...input }) =>
      writeEntry(userId, await findEntry(userId, id), input),
  }),
  defineTool({
    name: "mark_entries",
    title: "Mark entries as records",
    description:
      "Turn just_a_record on or off for many entries at once. Records stay in the log and count nowhere.",
    kind: "change",
    input: z.strictObject({
      ids: z.array(idSchema).min(1).max(500),
      just_a_record: z.boolean(),
    }),
    run: async (userId, { ids, just_a_record }) => ({
      changed: await markEntries(userId, ids, just_a_record),
    }),
  }),
  defineTool({
    name: "delete_entry",
    title: "Delete an entry",
    description: "Delete an entry for good. Balances update to match.",
    kind: "remove",
    input: z.strictObject({ id: idSchema }),
    run: async (userId, { id }) => {
      unwrap(await removeEntry(userId, id));
      return { deleted: id };
    },
  }),
];
