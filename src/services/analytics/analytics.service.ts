import "server-only";

import { APP_ROUTES } from "@/constants/app/app.constants";
import { ACCOUNT_TYPES } from "@/constants/account/account.constants";
import { prisma } from "@/lib/database/prisma";
import {
  addDays,
  addMonths,
  formatDate,
  fromDateKey,
  toDateKey,
} from "@/lib/date/date";
import { parseIcon, parseTone } from "@/lib/icon/icon-input";
import {
  getRefundedExpenses,
  sumRefunds,
} from "@/services/entry/refund.service";
import type {
  AnalyticsPeriod,
  AnalyticsView,
  BarPoint,
  BreakdownItem,
} from "@/types/analytics/analytics.types";

const FLOW_MONTHS = 6;

function getTrendKeys({ range, start, end, value }: AnalyticsPeriod) {
  if (range === "year") {
    return Array.from({ length: 12 }, (_, index) =>
      addMonths(`${value}-01`, index),
    );
  }

  const keys: string[] = [];

  for (let day = start; day < end; day = addDays(day, 1)) {
    keys.push(day);
  }

  return keys;
}

function toPoint(key: string): Omit<BarPoint, "value"> {
  return key.length === 7
    ? {
        key,
        label: formatDate(`${key}-01`, { month: "long", year: "numeric" }),
        axisLabel: formatDate(`${key}-01`, { month: "short" }),
      }
    : {
        key,
        label: formatDate(key, {
          weekday: "short",
          day: "numeric",
          month: "short",
        }),
        axisLabel: String(Number(key.slice(8))),
      };
}

export async function getSpent(userId: string, start: string, end: string) {
  const where = {
    userId,
    type: "EXPENSE",
    isRecord: false,
    date: { gte: fromDateKey(start), lt: fromDateKey(end) },
  } as const;
  const [{ _sum }, refunded] = await Promise.all([
    prisma.entry.aggregate({ where, _sum: { myShare: true } }),
    getRefundedExpenses(where),
  ]);
  return Number(_sum.myShare ?? 0) - sumRefunds(refunded);
}

export async function getAnalytics(
  userId: string,
  period: AnalyticsPeriod,
): Promise<AnalyticsView> {
  const { range, start, end, value, previousStart, previousEnd } = period;
  const dates = { gte: fromDateKey(start), lt: fromDateKey(end) };
  const spending = {
    userId,
    type: "EXPENSE",
    isRecord: false,
    date: dates,
  } as const;
  const flowKeys =
    range === "year"
      ? getTrendKeys(period)
      : Array.from({ length: FLOW_MONTHS }, (_, index) =>
          addMonths(value, index - FLOW_MONTHS + 1),
        );
  const flowDates = { gte: fromDateKey(`${flowKeys[0]}-01`), lt: dates.lt };
  const [
    days,
    refundedExpenses,
    previousSpent,
    byCategory,
    byAccount,
    tags,
    categories,
    accounts,
  ] = await Promise.all([
    prisma.entry.groupBy({
      by: ["date", "type"],
      where: {
        userId,
        type: { in: ["EXPENSE", "INCOME"] },
        isRecord: false,
        refundOfId: null,
        date: flowDates,
      },
      _sum: { myShare: true },
    }),
    getRefundedExpenses({ userId, date: flowDates }),
    getSpent(userId, previousStart, previousEnd),
    prisma.entry.groupBy({
      by: ["categoryId"],
      where: spending,
      _sum: { myShare: true },
    }),
    prisma.entry.groupBy({
      by: ["accountId"],
      where: { ...spending, accountId: { not: null } },
      _sum: { myShare: true },
    }),
    prisma.tag.findMany({
      where: { userId, entries: { some: spending } },
      select: {
        id: true,
        name: true,
        entries: { where: spending, select: { myShare: true } },
      },
    }),
    prisma.category.findMany({ where: { userId } }),
    prisma.moneyAccount.findMany({ where: { userId } }),
  ]);
  const spentByKey = new Map<string, number>();
  const incomeByKey = new Map<string, number>();

  for (const row of days) {
    const day = toDateKey(row.date);
    const target = row.type === "INCOME" ? incomeByKey : spentByKey;

    for (const key of [day, day.slice(0, 7)]) {
      target.set(key, (target.get(key) ?? 0) + Number(row._sum.myShare ?? 0));
    }
  }

  for (const { date, refunded } of refundedExpenses) {
    for (const key of [date, date.slice(0, 7)]) {
      spentByKey.set(key, (spentByKey.get(key) ?? 0) - refunded);
    }
  }

  const refundedHere = refundedExpenses.filter(({ date }) => date >= start);
  const trend = getTrendKeys(period).map((key) => ({
    ...toPoint(key),
    value: spentByKey.get(key) ?? 0,
  }));
  const incomeKeys = range === "year" ? flowKeys : [value];
  const monthQuery = range === "month" ? `&month=${value}` : "";

  function rank(items: BreakdownItem[]) {
    return items
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }

  return {
    spent: trend.reduce((total, point) => total + point.value, 0),
    income: incomeKeys.reduce(
      (total, key) => total + (incomeByKey.get(key) ?? 0),
      0,
    ),
    previousSpent,
    trend,
    flow: flowKeys.map((key) => ({
      ...toPoint(key),
      income: incomeByKey.get(key) ?? 0,
      spent: spentByKey.get(key) ?? 0,
    })),
    categories: rank(
      byCategory.map((row) => {
        const category = categories.find(({ id }) => id === row.categoryId);
        return {
          id: row.categoryId ?? "none",
          name: category?.name ?? "No category",
          value:
            Number(row._sum.myShare ?? 0) -
            sumRefunds(
              refundedHere.filter(
                ({ categoryId }) => categoryId === row.categoryId,
              ),
            ),
          icon: parseIcon(category?.icon) ?? "other",
          tone: parseTone(category?.tone),
          href: category
            ? `${APP_ROUTES.activity}?category=${category.id}${monthQuery}`
            : null,
        };
      }),
    ),
    accounts: rank(
      byAccount.flatMap((row) => {
        const account = accounts.find(({ id }) => id === row.accountId);
        return account
          ? {
              id: account.id,
              name: account.name,
              value:
                Number(row._sum.myShare ?? 0) -
                sumRefunds(
                  refundedHere.filter(
                    ({ accountId }) => accountId === row.accountId,
                  ),
                ),
              icon: ACCOUNT_TYPES[account.type].icon,
              tone: parseTone(account.tone),
              href: `${APP_ROUTES.activity}?account=${account.id}${monthQuery}`,
            }
          : [];
      }),
    ),
    tags: rank(
      tags.map(({ id, name, entries }) => ({
        id,
        name: `#${name}`,
        value:
          entries.reduce((total, entry) => total + Number(entry.myShare), 0) -
          sumRefunds(refundedHere.filter(({ tagIds }) => tagIds.includes(id))),
        href: `${APP_ROUTES.activity}?tag=${id}${monthQuery}`,
      })),
    ),
  };
}
