import "server-only";

import { z } from "zod";

import { MCP_LOG_FILTERS } from "@/constants/mcp/mcp.constants";
import { getNetBalance } from "@/lib/account/account-balance";
import { parseAnalyticsPeriod } from "@/lib/analytics/analytics-period";
import { addMonths, todayKey } from "@/lib/date/date";
import { defineTool, toRupees } from "@/lib/mcp/mcp-tool";
import { getAccounts } from "@/services/account/account.service";
import { getCardCycles } from "@/services/account/card.service";
import { getAnalytics, getSpent } from "@/services/analytics/analytics.service";
import { getBudgets } from "@/services/budget/budget.service";
import { getCategories, getTags } from "@/services/category/category.service";
import { describeBudget } from "@/services/mcp/mcp-budget-tools";
import { listMcpLogs } from "@/services/mcp/mcp-log.service";
import { getPeople } from "@/services/person/person.service";
import type { BreakdownItem } from "@/types/analytics/analytics.types";

function describeItems(items: BreakdownItem[]) {
  return items.map(({ name, value }) => ({ name, amount: toRupees(value) }));
}

export const OVERVIEW_TOOLS = [
  defineTool({
    name: "get_overview",
    title: "Get an overview",
    description:
      "Start here. Today's date, this month's spending, and every account, category, tag, person and budget.",
    kind: "read",
    input: z.strictObject({}),
    run: async (userId) => {
      const today = todayKey();
      const month = today.slice(0, 7);
      const [accounts, categories, tags, people, budgets, spent, cards] =
        await Promise.all([
          getAccounts(userId),
          getCategories(userId),
          getTags(userId),
          getPeople(userId),
          getBudgets(userId),
          getSpent(userId, `${month}-01`, `${addMonths(month, 1)}-01`),
          getCardCycles(userId, today),
        ]);

      return {
        today,
        currency: "INR",
        spent_this_month: toRupees(spent),
        net_balance: toRupees(getNetBalance(accounts)),
        accounts: accounts.map((account) => ({
          id: account.id,
          name: account.name,
          type: account.type,
          balance: toRupees(account.balance),
          last_four: account.lastFour,
          credit_limit:
            account.creditLimit === null ? null : toRupees(account.creditLimit),
          limit_left:
            account.limitLeft === null ? null : toRupees(account.limitLeft),
          shares_limit_with:
            accounts.find(({ id }) => id === account.limitAccountId)?.name ??
            null,
          bank_account:
            accounts.find(({ id }) => id === account.linkedAccountId)?.name ??
            null,
          archived: account.isArchived,
        })),
        card_bills: cards.map((card) => ({
          card: card.name,
          statement_on: card.statementOn,
          due_on: card.dueOn,
          statement_amount: toRupees(card.statementDue),
          left_to_pay: toRupees(card.remaining),
          spent_since_statement: toRupees(card.spentSince),
        })),
        categories: categories.map(({ id, name, type, icon, tone }) => ({
          id,
          name,
          type,
          icon,
          color: tone,
        })),
        tags: tags.map(({ name }) => name),
        people: people.map(({ id, name, balance }) => ({
          id,
          name,
          balance: toRupees(balance),
        })),
        budgets: budgets.map(describeBudget),
      };
    },
  }),
  defineTool({
    name: "get_analytics",
    title: "Get analytics",
    description:
      "Spending and income for a month or a year, by day or month, category, account and tag. Refunds linked to an expense come off its spending and aren't income. Give one of month or year, or neither for this month.",
    kind: "read",
    input: z.strictObject({
      month: z
        .string()
        .regex(/^\d{4}-\d{2}$/)
        .optional()
        .describe("YYYY-MM"),
      year: z.int().min(2000).max(2100).optional(),
    }),
    run: async (userId, { month, year }) => {
      const period = parseAnalyticsPeriod(
        { month, year: year ? String(year) : undefined },
        todayKey(),
      );
      const view = await getAnalytics(userId, period);

      return {
        period: period.label,
        spent: toRupees(view.spent),
        income: toRupees(view.income),
        compared_with: period.previousLabel,
        previous_spent: toRupees(view.previousSpent),
        spending: view.trend
          .filter(({ value }) => value > 0)
          .map(({ key, value }) => ({ when: key, amount: toRupees(value) })),
        income_and_spending: view.flow.map(({ key, income, spent }) => ({
          month: key,
          income: toRupees(income),
          spent: toRupees(spent),
        })),
        categories: describeItems(view.categories),
        accounts: describeItems(view.accounts),
        tags: describeItems(view.tags),
      };
    },
  }),
  defineTool({
    name: "get_mcp_log",
    title: "Get the connection log",
    description:
      "What connected apps have done in this tracker, newest first. Kept for 90 days.",
    kind: "read",
    input: z.strictObject({
      show: z.enum(MCP_LOG_FILTERS.map(({ value }) => value)).default("all"),
      limit: z.int().min(1).max(200).default(50),
    }),
    run: async (userId, { show, limit }) => {
      const { logs, hasMore } = await listMcpLogs(userId, show, limit);
      return {
        calls: logs.map((log) => ({
          tool: log.tool,
          app: log.clientName,
          at: log.createdAt,
          input: log.input,
          error: log.error,
          duration_ms: log.durationMs,
        })),
        has_more: hasMore,
      };
    },
  }),
];
