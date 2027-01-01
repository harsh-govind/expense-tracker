import "server-only";

import { z } from "zod";

import {
  BUDGET_LIMITS,
  BUDGET_PERIODS,
} from "@/constants/budget/budget.constants";
import { parseBudgetInput } from "@/lib/budget/budget-input";
import { getDefaultStart } from "@/lib/budget/budget-period";
import { todayKey } from "@/lib/date/date";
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
import {
  getBudget,
  getBudgetFormOptions,
  getBudgets,
  pauseBudget,
  removeBudget,
  saveBudget,
} from "@/services/budget/budget.service";
import type { BudgetProgress, BudgetView } from "@/types/budget/budget.types";

const ALERT_LEVELS = [50, 75, 80, 90] as const;

const DEFAULT_ALERT = 80;

const budgetSchema = z.strictObject({
  amount: amountSchema.optional(),
  name: z.string().max(BUDGET_LIMITS.name).optional(),
  repeats: z.enum(BUDGET_PERIODS.map(({ value }) => value)).optional(),
  starts_on: dateSchema
    .optional()
    .describe(
      "Any date. A monthly budget starting on the 25th always runs from the 25th.",
    ),
  ends_on: dateSchema
    .nullable()
    .optional()
    .describe("Needed for ONCE. null removes it from a repeating budget."),
  categories: z
    .array(referenceSchema)
    .max(BUDGET_LIMITS.choices)
    .optional()
    .describe("Expense categories that count. Empty means all."),
  tags: z
    .array(z.string().min(1).max(30))
    .max(20)
    .optional()
    .describe("Counts entries with any of these tags. Empty means all."),
  accounts: z
    .array(referenceSchema)
    .max(BUDGET_LIMITS.choices)
    .optional()
    .describe("Accounts that count. Empty means all."),
  carry_over: z
    .boolean()
    .optional()
    .describe("Move what's left, or overspent, to the next period"),
  warn_at: z
    .literal(ALERT_LEVELS)
    .nullable()
    .optional()
    .describe("Percent used. null warns only when it's over."),
});

function describePeriod(period: BudgetProgress) {
  return {
    period: period.label,
    budget: toRupees(period.limit),
    carried_over: toRupees(period.carried),
    available: toRupees(period.available),
    spent: toRupees(period.spent),
    left: toRupees(period.left),
    percent_used: period.percent,
    status: period.status,
  };
}

export function describeBudget(budget: BudgetView) {
  return {
    id: budget.id,
    name: budget.name,
    counts: budget.scope,
    repeats: budget.period,
    starts_on: budget.startsOn,
    ends_on: budget.endsOn,
    state: budget.isPaused ? "paused" : budget.state,
    carry_over: budget.rollsOver,
    warn_at: budget.alertAt,
    current: {
      ...describePeriod(budget.current),
      days_left: budget.pace.daysLeft,
      can_spend_per_day: toRupees(budget.pace.perDay),
    },
  };
}

async function findBudget(userId: string, id: string) {
  const found = await getBudget(userId, id);

  if (!found) {
    throw new McpToolError("That budget no longer exists.");
  }

  return found;
}

async function writeBudget(
  userId: string,
  budget: BudgetView | null,
  input: z.infer<typeof budgetSchema>,
) {
  const { categories, accounts } = await getBudgetFormOptions(userId);
  const period = input.repeats ?? budget?.period ?? "MONTHLY";
  const { value } = unwrap(
    parseBudgetInput({
      period,
      name: input.name ?? budget?.name,
      amount: input.amount ? toPaise(input.amount) : budget?.amount,
      startsOn:
        input.starts_on ??
        budget?.startsOn ??
        getDefaultStart(period, todayKey()),
      endsOn: input.ends_on === undefined ? budget?.endsOn : input.ends_on,
      rollsOver: input.carry_over ?? budget?.rollsOver ?? false,
      alertAt:
        input.warn_at === undefined
          ? budget
            ? budget.alertAt
            : DEFAULT_ALERT
          : input.warn_at,
      categoryIds:
        input.categories?.map(
          (reference) => pick(categories, reference, "expense category").id,
        ) ?? budget?.categoryIds,
      accountIds:
        input.accounts?.map(
          (reference) => pick(accounts, reference, "account").id,
        ) ?? budget?.accountIds,
      tags: input.tags ?? budget?.tags,
    }),
  );
  const { id } = unwrap(await saveBudget(userId, budget?.id ?? null, value));
  return describeBudget((await findBudget(userId, id)).budget);
}

export const BUDGET_TOOLS = [
  defineTool({
    name: "list_budgets",
    title: "List budgets",
    description:
      "Every budget with what's spent and left in its current period.",
    kind: "read",
    input: z.strictObject({}),
    run: async (userId) => ({
      budgets: (await getBudgets(userId)).map(describeBudget),
    }),
  }),
  defineTool({
    name: "get_budget",
    title: "Get a budget's history",
    description: "One budget with up to 12 periods, oldest first.",
    kind: "read",
    input: z.strictObject({ id: idSchema }),
    run: async (userId, { id }) => {
      const { budget, history } = await findBudget(userId, id);
      return {
        ...describeBudget(budget),
        history: history.map(describePeriod),
      };
    },
  }),
  defineTool({
    name: "add_budget",
    title: "Add a budget",
    description:
      "Cap spending overall, or for any mix of categories, tags and accounts. It repeats monthly unless you say otherwise.",
    kind: "add",
    input: budgetSchema.extend({ amount: amountSchema }),
    run: (userId, input) => writeBudget(userId, null, input),
  }),
  defineTool({
    name: "update_budget",
    title: "Edit a budget",
    description:
      "Change only the fields you send. A new amount starts from the current period. Changing repeats or starts_on recalculates earlier periods.",
    kind: "change",
    input: budgetSchema.extend({ id: idSchema }),
    run: async (userId, { id, ...input }) =>
      writeBudget(userId, (await findBudget(userId, id)).budget, input),
  }),
  defineTool({
    name: "pause_budget",
    title: "Pause or resume a budget",
    description: "A paused budget gives no warnings and is hidden from Home.",
    kind: "change",
    input: z.strictObject({ id: idSchema, paused: z.boolean() }),
    run: async (userId, { id, paused }) => {
      unwrap(await pauseBudget(userId, id, paused));
      return { id, paused };
    },
  }),
  defineTool({
    name: "delete_budget",
    title: "Delete a budget",
    description: "Delete a budget and its history. Entries stay.",
    kind: "remove",
    input: z.strictObject({ id: idSchema }),
    run: async (userId, { id }) => {
      unwrap(await removeBudget(userId, id));
      return { deleted: id };
    },
  }),
];
