import "server-only";

import { z } from "zod";

import {
  RECURRING_PERIODS,
  UPCOMING_DAYS,
} from "@/constants/recurring/recurring.constants";
import { todayKey } from "@/lib/date/date";
import {
  amountSchema,
  dateSchema,
  defineTool,
  idSchema,
  McpToolError,
  toRupees,
  unwrap,
} from "@/lib/mcp/mcp-tool";
import { parseRecurringInput } from "@/lib/recurring/recurring-input";
import { getEntryFormOptions } from "@/services/entry/entry.service";
import {
  buildEntryFields,
  describeEntry,
  entrySchema,
} from "@/services/mcp/mcp-entry-tools";
import {
  addNextEntry,
  getRecurring,
  getUpcoming,
  pauseRecurring,
  removeRecurring,
  saveRecurring,
  skipNextEntry,
} from "@/services/recurring/recurring.service";
import type { RecurringView } from "@/types/recurring/recurring.types";

const recurringSchema = entrySchema.omit({ date: true, time: true }).extend({
  repeats: z.enum(RECURRING_PERIODS.map(({ value }) => value)).optional(),
  starts_on: dateSchema
    .optional()
    .describe("The first date. Later ones follow from it."),
  ends_on: dateSchema.nullable().optional(),
  add_automatically: z
    .boolean()
    .optional()
    .describe("false only reminds the person to add it on the day"),
  remind_days_before: z.literal([1, 3, 7]).nullable().optional(),
});

async function describe(userId: string, item: RecurringView) {
  const entry = {
    ...item.template,
    id: item.id,
    date: item.startsOn,
    time: null,
    attachments: [],
    refundOf: null,
    refunds: [],
  };
  const { date, ...fields } = describeEntry(
    entry,
    await getEntryFormOptions(userId, entry),
  );

  return {
    ...fields,
    time: undefined,
    repeats: item.period,
    starts_on: date,
    ends_on: item.endsOn,
    next_on: item.nextOn,
    add_automatically: item.isAutomatic,
    remind_days_before: item.remindDays,
    paused: item.isPaused,
    problem: item.lastError,
  };
}

async function findRecurring(userId: string, id: string) {
  const item = (await getRecurring(userId)).find((row) => row.id === id);

  if (!item) {
    throw new McpToolError("That recurring entry no longer exists.");
  }

  return item;
}

async function writeRecurring(
  userId: string,
  item: RecurringView | null,
  input: z.infer<typeof recurringSchema>,
) {
  const entry = item
    ? {
        ...item.template,
        id: item.id,
        date: item.startsOn,
        time: null,
        attachments: [],
        refundOf: null,
        refunds: [],
      }
    : null;
  const options = await getEntryFormOptions(userId, entry);
  const { value } = unwrap(
    parseRecurringInput({
      ...buildEntryFields(entry, input, options),
      period: input.repeats ?? item?.period ?? "MONTHLY",
      startsOn: input.starts_on ?? item?.startsOn ?? todayKey(),
      endsOn: input.ends_on === undefined ? item?.endsOn : input.ends_on,
      isAutomatic: input.add_automatically ?? item?.isAutomatic ?? true,
      remindDays:
        input.remind_days_before === undefined
          ? item?.remindDays
          : input.remind_days_before,
    }),
  );
  const { id } = unwrap(await saveRecurring(userId, item?.id ?? null, value));
  return describe(userId, await findRecurring(userId, id));
}

export const RECURRING_TOOLS = [
  defineTool({
    name: "list_recurring",
    title: "List recurring entries",
    description: `Rent, subscriptions, salary and other repeating entries, and everything due in the next ${UPCOMING_DAYS} days including card bills.`,
    kind: "read",
    input: z.strictObject({}),
    run: async (userId) => {
      const items = await getRecurring(userId);
      const upcoming = await getUpcoming(userId, items);

      return {
        recurring: await Promise.all(
          items.map((item) => describe(userId, item)),
        ),
        coming_up: upcoming.map(({ title, type, amount, date }) => ({
          title,
          type,
          amount: toRupees(amount),
          date,
        })),
      };
    },
  }),
  defineTool({
    name: "add_recurring",
    title: "Add a recurring entry",
    description:
      "Add an expense, income or transfer that repeats, monthly unless you say otherwise. If starts_on is in the past, the missed dates are added right away.",
    kind: "add",
    input: recurringSchema.extend({ amount: amountSchema }),
    run: (userId, input) => writeRecurring(userId, null, input),
  }),
  defineTool({
    name: "update_recurring",
    title: "Edit a recurring entry",
    description:
      "Change only the fields you send. Entries already added stay as they are.",
    kind: "change",
    input: recurringSchema.extend({ id: idSchema }),
    run: async (userId, { id, ...input }) =>
      writeRecurring(userId, await findRecurring(userId, id), input),
  }),
  defineTool({
    name: "handle_next_recurring",
    title: "Add or skip the next one",
    description:
      "Add a recurring entry's next date now, skip it, or pause or resume the whole thing.",
    kind: "change",
    input: z.strictObject({
      id: idSchema,
      action: z.enum(["ADD_NOW", "SKIP", "PAUSE", "RESUME"]),
    }),
    run: async (userId, { id, action }) => {
      if (action === "ADD_NOW") {
        unwrap(await addNextEntry(userId, id));
      } else if (action === "SKIP") {
        unwrap(await skipNextEntry(userId, id));
      } else {
        unwrap(await pauseRecurring(userId, id, action === "PAUSE"));
      }

      const item = await findRecurring(userId, id);
      return { id, next_on: item.nextOn, paused: item.isPaused };
    },
  }),
  defineTool({
    name: "delete_recurring",
    title: "Delete a recurring entry",
    description: "Stop something from repeating. Entries already added stay.",
    kind: "remove",
    input: z.strictObject({ id: idSchema }),
    run: async (userId, { id }) => {
      unwrap(await removeRecurring(userId, id));
      return { deleted: id };
    },
  }),
];
