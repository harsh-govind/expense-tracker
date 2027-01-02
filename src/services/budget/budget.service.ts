import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { BUDGET_HISTORY_COUNT } from "@/constants/budget/budget.constants";
import { getBudgetAlert, matchesBudget } from "@/lib/budget/budget-alert";
import {
  getBudgetRange,
  getBudgetState,
  getCurrentIndex,
} from "@/lib/budget/budget-period";
import { getBudgetPace, getBudgetPeriods } from "@/lib/budget/budget-progress";
import { getBudgetEntryWhere } from "@/lib/budget/budget-where";
import { prisma } from "@/lib/database/prisma";
import { fromDateKey, toDateKey, todayKey } from "@/lib/date/date";
import { parseIcon, parseTone } from "@/lib/icon/icon-input";
import { formatMoney } from "@/lib/money/money";
import { getAccounts } from "@/services/account/account.service";
import { getCategories, getTags } from "@/services/category/category.service";
import { getRefundedExpenses } from "@/services/entry/refund.service";
import { track } from "@/services/history/history-recorder";
import { defer, notify } from "@/services/notification/notification.service";
import type { ActionResult, SaveResult } from "@/types/action/action.types";
import type {
  BudgetFormOptions,
  BudgetInput,
  BudgetMatch,
  BudgetProgress,
  BudgetRules,
  BudgetView,
} from "@/types/budget/budget.types";

const MISSING_BUDGET = "That budget no longer exists.";

const BUDGET_INCLUDE = {
  categories: {
    select: { id: true, name: true, icon: true, tone: true },
    orderBy: [{ position: "asc" }, { id: "asc" }],
  },
  tags: { select: { name: true }, orderBy: { name: "asc" } },
  accounts: { select: { id: true, name: true }, orderBy: { id: "asc" } },
  limits: { orderBy: { startsOn: "asc" } },
} satisfies Prisma.BudgetInclude;

type BudgetRow = Prisma.BudgetGetPayload<{ include: typeof BUDGET_INCLUDE }>;

function toRules(row: BudgetRow): BudgetRules {
  return {
    period: row.period,
    startsOn: toDateKey(row.startsOn),
    endsOn: row.endsOn ? toDateKey(row.endsOn) : null,
    rollsOver: row.rollsOver,
    alertAt: row.alertAt,
    limits: row.limits.map(({ startsOn, amount }) => ({
      startsOn: toDateKey(startsOn),
      amount: Number(amount),
    })),
  };
}

function toScope({ categories, tags, accounts }: BudgetRow) {
  return (
    [categories, tags.map(({ name }) => ({ name: `#${name}` })), accounts]
      .map((items) => items.map(({ name }) => name).join(", "))
      .filter(Boolean)
      .join(" · ") || "All spending"
  );
}

async function loadBudget(
  userId: string,
  row: BudgetRow,
  today: string,
  periodCount: number,
): Promise<{ budget: BudgetView; history: BudgetProgress[] }> {
  const rules = toRules(row);
  const lastIndex = getCurrentIndex(rules, today);
  const firstIndex = rules.rollsOver
    ? 0
    : Math.max(lastIndex - periodCount + 1, 0);
  const filters = {
    categoryIds: row.categories.map(({ id }) => id),
    accountIds: row.accounts.map(({ id }) => id),
    tags: row.tags.map(({ name }) => name),
  };
  const where = getBudgetEntryWhere(userId, filters, {
    start: getBudgetRange(rules, firstIndex).start,
    end: getBudgetRange(rules, lastIndex).end,
  });
  const [days, refundedExpenses] = await Promise.all([
    prisma.entry.groupBy({
      by: ["date"],
      where,
      _sum: { myShare: true },
    }),
    getRefundedExpenses(where),
  ]);
  const spentByDay = new Map(
    days.map(({ date, _sum }) => [toDateKey(date), Number(_sum.myShare ?? 0)]),
  );

  for (const { date, refunded } of refundedExpenses) {
    spentByDay.set(date, (spentByDay.get(date) ?? 0) - refunded);
  }

  const history = getBudgetPeriods(
    rules,
    spentByDay,
    firstIndex,
    lastIndex,
  ).slice(-periodCount);
  const current = history[history.length - 1];
  const [category] = row.categories;
  const { period, startsOn, endsOn, rollsOver, alertAt } = rules;

  return {
    history,
    budget: {
      period,
      startsOn,
      endsOn,
      rollsOver,
      alertAt,
      ...filters,
      id: row.id,
      name: row.name,
      amount: current.limit,
      isPaused: row.pausedAt !== null,
      state: getBudgetState(rules, today),
      scope: toScope(row),
      icon:
        row.categories.length === 1
          ? (parseIcon(category.icon) ?? "other")
          : "budget",
      tone: row.categories.length === 1 ? parseTone(category.tone) : "blue",
      current,
      pace: getBudgetPace(current, current.spent, current.left, today),
    },
  };
}

export async function getBudgets(userId: string): Promise<BudgetView[]> {
  const today = todayKey();
  const rows = await prisma.budget.findMany({
    where: { userId },
    include: BUDGET_INCLUDE,
    orderBy: { id: "asc" },
  });
  const loaded = await Promise.all(
    rows.map((row) => loadBudget(userId, row, today, 1)),
  );

  return loaded.map(({ budget }) => budget);
}

export async function getBudget(userId: string, id: string) {
  const row = await prisma.budget.findFirst({
    where: { id, userId },
    include: BUDGET_INCLUDE,
  });

  return row ? loadBudget(userId, row, todayKey(), BUDGET_HISTORY_COUNT) : null;
}

export async function getBudgetFormOptions(
  userId: string,
): Promise<BudgetFormOptions> {
  const [categories, tags, accounts] = await Promise.all([
    getCategories(userId),
    getTags(userId),
    getAccounts(userId),
  ]);

  return {
    categories: categories.filter(({ type }) => type === "EXPENSE"),
    tags,
    accounts,
    today: todayKey(),
  };
}

export async function getBudgetAlerts(userId: string, entry: BudgetMatch) {
  if (entry.isRecord) {
    return [];
  }

  const budgets = (await getBudgets(userId)).filter(
    (budget) =>
      !budget.isPaused &&
      budget.state === "active" &&
      budget.current.status !== "ok" &&
      matchesBudget(budget, entry),
  );

  if (budgets.length) {
    defer(() =>
      Promise.all(
        budgets.map(({ id, name, current }) =>
          notify(userId, {
            kind: "BUDGET",
            key: `budget:${id}:${current.start}:${current.status}`,
            title:
              current.status === "over"
                ? `${name} budget is over`
                : `${name} budget is almost used up`,
            body:
              current.status === "over"
                ? `${formatMoney(-current.left)} over ${formatMoney(current.available)}`
                : `${formatMoney(current.left)} left of ${formatMoney(current.available)}`,
            href: `${APP_ROUTES.budgets}/${id}`,
          }),
        ),
      ),
    );
  }

  return budgets.map(getBudgetAlert).filter((alert) => alert !== null);
}

async function writeBudget(
  userId: string,
  id: string | null,
  input: BudgetInput,
): Promise<SaveResult> {
  const { amount, categoryIds, accountIds, tags, startsOn, endsOn, ...fields } =
    input;
  const [categories, accounts, existing] = await Promise.all([
    prisma.category.findMany({
      where: { userId, type: "EXPENSE", id: { in: categoryIds } },
      select: { name: true },
    }),
    prisma.moneyAccount.findMany({
      where: { userId, id: { in: accountIds } },
      select: { name: true },
    }),
    id
      ? prisma.budget.findFirst({
          where: { id, userId },
          select: { period: true, startsOn: true },
        })
      : null,
  ]);

  if (id && !existing) {
    return { ok: false, error: MISSING_BUDGET };
  }

  if (
    categories.length !== categoryIds.length ||
    accounts.length !== accountIds.length
  ) {
    return {
      ok: false,
      error: "Something you picked no longer exists. Reload and try again.",
    };
  }

  const names = [
    ...categories.map(({ name }) => name),
    ...tags.map((tag) => `#${tag}`),
    ...accounts.map(({ name }) => name),
  ];
  const data = {
    ...fields,
    name:
      fields.name ||
      (names.length > 1
        ? `${names[0]} and ${names.length - 1} more`
        : (names[0] ?? "All spending")),
    startsOn: fromDateKey(startsOn),
    endsOn: endsOn ? fromDateKey(endsOn) : null,
  };
  const categoryLinks = categoryIds.map((categoryId) => ({ id: categoryId }));
  const accountLinks = accountIds.map((accountId) => ({ id: accountId }));
  const tagLinks = tags.map((name) => ({
    where: { userId_name: { userId, name } },
    create: { userId, name },
  }));

  if (!id || !existing) {
    const budget = await prisma.budget.create({
      select: { id: true },
      data: {
        ...data,
        userId,
        categories: { connect: categoryLinks },
        accounts: { connect: accountLinks },
        tags: { connectOrCreate: tagLinks },
        limits: { create: { startsOn: data.startsOn, amount } },
      },
    });
    return { ok: true, id: budget.id };
  }

  const isSameSchedule =
    existing.period === input.period &&
    toDateKey(existing.startsOn) === startsOn;
  const limitStart = isSameSchedule
    ? fromDateKey(
        getBudgetRange(input, getCurrentIndex(input, todayKey())).start,
      )
    : data.startsOn;

  await prisma.budget.update({
    where: { id, userId },
    data: {
      ...data,
      categories: { set: categoryLinks },
      accounts: { set: accountLinks },
      tags: { set: [], connectOrCreate: tagLinks },
      limits: {
        deleteMany: isSameSchedule ? { startsOn: { gte: limitStart } } : {},
        create: { startsOn: limitStart, amount },
      },
    },
  });
  return { ok: true, id };
}

async function setBudgetPaused(
  userId: string,
  id: string,
  isPaused: boolean,
): Promise<ActionResult> {
  const { count } = await prisma.budget.updateMany({
    where: { id, userId },
    data: { pausedAt: isPaused ? new Date() : null },
  });
  return count ? { ok: true } : { ok: false, error: MISSING_BUDGET };
}

async function deleteBudget(userId: string, id: string): Promise<ActionResult> {
  const { count } = await prisma.budget.deleteMany({ where: { id, userId } });
  return count ? { ok: true } : { ok: false, error: MISSING_BUDGET };
}

export function saveBudget(
  userId: string,
  id: string | null,
  input: BudgetInput,
): Promise<SaveResult> {
  return track(userId, "BUDGET", id, () => writeBudget(userId, id, input));
}

export function pauseBudget(
  userId: string,
  id: string,
  isPaused: boolean,
): Promise<ActionResult> {
  return track(userId, "BUDGET", id, () =>
    setBudgetPaused(userId, id, isPaused),
  );
}

export function removeBudget(
  userId: string,
  id: string,
): Promise<ActionResult> {
  return track(userId, "BUDGET", id, () => deleteBudget(userId, id));
}
