import { BUDGET_PROJECTION_DAYS } from "@/constants/budget/budget.constants";
import {
  countDays,
  formatBudgetRange,
  getBudgetRange,
} from "@/lib/budget/budget-period";
import { addDays } from "@/lib/date/date";
import type {
  BudgetLimitView,
  BudgetPace,
  BudgetProgress,
  BudgetRange,
  BudgetRules,
  BudgetStatus,
} from "@/types/budget/budget.types";

function getLimit(limits: BudgetLimitView[], start: string) {
  const sorted = limits.toSorted((a, b) =>
    a.startsOn.localeCompare(b.startsOn),
  );
  const match =
    sorted.findLast(({ startsOn }) => startsOn <= start) ?? sorted[0];
  return match?.amount ?? 0;
}

export function getBudgetStatus(
  spent: number,
  available: number,
  alertAt: number | null,
): BudgetStatus {
  if (spent > Math.max(available, 0)) {
    return "over";
  }

  return alertAt !== null && spent > 0 && spent * 100 >= available * alertAt
    ? "near"
    : "ok";
}

export function getBudgetPeriods(
  rules: BudgetRules,
  spentByDay: Map<string, number>,
  firstIndex: number,
  lastIndex: number,
): BudgetProgress[] {
  const ranges = Array.from({ length: lastIndex - firstIndex + 1 }, (_, step) =>
    getBudgetRange(rules, firstIndex + step),
  );
  const totals = ranges.map(() => 0);
  let position = 0;

  for (const [day, amount] of [...spentByDay].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    while (position < ranges.length && day >= ranges[position].end) {
      position += 1;
    }

    if (position < ranges.length && day >= ranges[position].start) {
      totals[position] += amount;
    }
  }

  let carried = 0;

  return ranges.map((range, step) => {
    const limit = getLimit(rules.limits, range.start);
    const spent = totals[step];
    const available = limit + carried;
    const progress: BudgetProgress = {
      ...range,
      label: formatBudgetRange(rules, range),
      limit,
      carried,
      available,
      spent,
      left: available - spent,
      percent:
        available > 0
          ? Math.round((spent / available) * 100)
          : spent > 0
            ? 100
            : 0,
      status: getBudgetStatus(spent, available, rules.alertAt),
    };

    carried = rules.rollsOver ? progress.left : 0;
    return progress;
  });
}

export function getBudgetPace(
  { start, end }: BudgetRange,
  spent: number,
  left: number,
  today: string,
): BudgetPace {
  const total = countDays(start, end);
  const passed = Math.min(
    Math.max(countDays(start, addDays(today, 1)), 0),
    total,
  );
  const daysLeft = today < end ? Math.min(countDays(today, end), total) : 0;

  return {
    elapsed: passed / total,
    daysLeft,
    perDay: daysLeft ? Math.floor(Math.max(left, 0) / daysLeft / 100) * 100 : 0,
    projected:
      daysLeft && passed >= BUDGET_PROJECTION_DAYS && passed < total
        ? Math.round(spent / passed / 100) * 100 * total
        : null,
  };
}
