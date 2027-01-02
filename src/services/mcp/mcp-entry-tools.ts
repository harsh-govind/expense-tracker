import "server-only";

import { z } from "zod";

import {
  ENTRY_LIMITS,
  ENTRY_SORTS,
  ENTRY_TYPES,
  NO_CATEGORY,
  SEARCH_LENGTH,
  SPLIT_MODES,
} from "@/constants/entry/entry.constants";
import { MCP_ME } from "@/constants/mcp/mcp.constants";
import { parseEntryFilters } from "@/lib/entry/entry-filters";
import { parseEntryInput } from "@/lib/entry/entry-input";
import {
  amountSchema,
  dateSchema,
  defineTool,
  idSchema,
  McpToolError,
  pick,
  referenceSchema,
  timeSchema,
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
  summarizeEntries,
} from "@/services/entry/entry.service";
import { getRefundTarget } from "@/services/entry/refund.service";
import type {
  EntryDraft,
  EntryFormOptions,
  RefundLink,
} from "@/types/entry/entry.types";

const typeSchema = z.enum(ENTRY_TYPES.map(({ value }) => value));

const referencesSchema = z.union([
  referenceSchema,
  z.array(referenceSchema).min(1).max(50),
]);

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
  time: timeSchema
    .nullable()
    .optional()
    .describe(
      "24-hour HH:MM, India time. Only send it when you know it. null clears it",
    ),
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

const refundSchema = entrySchema.extend({
  refund_of: idSchema
    .nullable()
    .optional()
    .describe(
      "Only for income: the id of the expense this money refunds, in full or in part. It then comes off that expense's spending instead of counting as income. On a split expense, each person's part also comes off what they owe, so don't add a settlement for it.",
    ),
});

function describeLink({ id, title, date, amount }: RefundLink) {
  return { id, title, date, amount: toRupees(amount) };
}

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
    time: entry.time,
    account: nameOf(options.accounts, entry.accountId),
    to_account: nameOf(options.accounts, entry.toAccountId),
    category: nameOf(options.categories, entry.categoryId),
    tags: entry.tags,
    just_a_record: entry.isRecord,
    ...(entry.refundOf ? { refund_of: describeLink(entry.refundOf) } : {}),
    ...(entry.refunds.length
      ? {
          refunds: entry.refunds.map(describeLink),
          refunded: toRupees(
            entry.refunds.reduce((total, { amount }) => total + amount, 0),
          ),
        }
      : {}),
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
    time: input.time === undefined ? entry?.time : input.time,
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
  { refund_of: refundOfId, ...input }: z.infer<typeof refundSchema>,
) {
  const [options, target] = await Promise.all([
    getEntryFormOptions(userId, entry),
    refundOfId
      ? getRefundTarget(userId, refundOfId, entry?.id)
      : (entry?.refundOf ?? null),
  ]);

  if (refundOfId && !target) {
    throw new McpToolError("No expense has that refund_of id.");
  }

  const fields = buildEntryFields(
    entry,
    refundOfId && !entry ? { type: "INCOME", ...input } : input,
    options,
  );
  const hasAccount = options.accounts.some(
    ({ id }) => id === target?.accountId,
  );
  const { value } = unwrap(
    parseEntryInput({
      ...fields,
      accountId:
        !entry && !input.account && hasAccount
          ? target?.accountId
          : fields.accountId,
      refundOfId:
        refundOfId === undefined
          ? fields.type === "INCOME"
            ? target?.id
            : null
          : refundOfId,
    }),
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
      "Search expenses, income and transfers, newest first. Filters combine. my_share is the person's own part of a split, and refunded is how much of it came back. The spent total is after refunds, and linked refunds aren't in income.",
    kind: "read",
    input: z.strictObject({
      query: z
        .string()
        .max(SEARCH_LENGTH)
        .optional()
        .describe(
          "Every word must match a title, note, category, account, tag, person, attachment or exact amount. Put - before a word to leave it out",
        ),
      type: typeSchema.optional(),
      account: referencesSchema.optional(),
      category: referencesSchema
        .optional()
        .describe(`One or several. "${NO_CATEGORY}" finds entries without one`),
      tag: referencesSchema.optional(),
      person: referencesSchema
        .optional()
        .describe("Who paid or shares the entry"),
      min_amount: amountSchema.optional(),
      max_amount: amountSchema.optional(),
      has_attachment: z.boolean().optional(),
      just_a_record: z
        .boolean()
        .optional()
        .describe("true for records only, false for entries that count"),
      from: dateSchema.optional(),
      to: dateSchema.optional().describe("Included. YYYY-MM-DD"),
      sort: z.enum(ENTRY_SORTS.map(({ value }) => value)).default("newest"),
      limit: z.int().min(1).max(200).default(50),
    }),
    run: async (userId, input) => {
      const { accounts, categories, tags, people } =
        await getEntryFormOptions(userId);
      const toIds = (
        items: { id: string; name: string }[],
        references: string | string[] | undefined,
        label: string,
      ) => [references ?? []].flat().map((item) => pick(items, item, label).id);
      const filters = {
        ...parseEntryFilters({ q: input.query }),
        type: input.type ?? null,
        accountIds: toIds(accounts, input.account, "account"),
        categoryIds: toIds(
          [...categories, { id: NO_CATEGORY, name: NO_CATEGORY }],
          input.category,
          "category",
        ),
        tagIds: toIds(
          tags,
          [input.tag ?? []].flat().map((tag) => tag.replace(/^#/, "")),
          "tag",
        ),
        personIds: toIds(people, input.person, "person"),
        hasAttachment: input.has_attachment ?? null,
        isRecord: input.just_a_record ?? null,
        min: input.min_amount ? toPaise(input.min_amount) : null,
        max: input.max_amount ? toPaise(input.max_amount) : null,
        from: input.from ?? null,
        to: input.to ?? null,
        sort: input.sort,
        limit: input.limit,
      };
      const [{ entries, hasMore }, summary] = await Promise.all([
        listEntries(userId, filters),
        summarizeEntries(userId, filters),
      ]);

      return {
        entries: entries.map(
          ({
            id,
            type,
            title,
            date,
            time,
            amount,
            myShare,
            refunded,
            refundOfId,
            isRecord,
            detail,
            tags: names,
          }) => ({
            id,
            type,
            title,
            date,
            time,
            amount: toRupees(amount),
            my_share: toRupees(myShare),
            ...(refunded ? { refunded: toRupees(refunded) } : {}),
            ...(refundOfId ? { refund_of: refundOfId } : {}),
            just_a_record: isRecord,
            detail,
            tags: names,
          }),
        ),
        has_more: hasMore,
        matches: summary.count,
        spent: toRupees(summary.spent),
        income: toRupees(summary.income),
      };
    },
  }),
  defineTool({
    name: "get_entry",
    title: "Get an entry",
    description:
      "Everything about one entry, including its note, split and linked refunds.",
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
      "Add an expense, income or transfer. The type defaults to EXPENSE, the date to today, the time to blank and the account to the last one used. For money back on an expense, set refund_of to that expense's id: it's added as income to the same account. Several partial refunds can share one expense. Returns warnings for budgets that are close or over.",
    kind: "add",
    input: refundSchema.extend({ amount: amountSchema }),
    run: (userId, input) => writeEntry(userId, null, input),
  }),
  defineTool({
    name: "update_entry",
    title: "Edit an entry",
    description:
      "Change only the fields you send. Send null for time, category, split or refund_of to remove it.",
    kind: "change",
    input: refundSchema.extend({ id: idSchema }),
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
    description:
      "Delete an entry for good. Balances update to match. Refunds linked to a deleted expense stay and count as income.",
    kind: "remove",
    input: z.strictObject({ id: idSchema }),
    run: async (userId, { id }) => {
      unwrap(await removeEntry(userId, id));
      return { deleted: id };
    },
  }),
];
