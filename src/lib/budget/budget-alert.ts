import { formatMoney } from "@/lib/money/money";
import type { BudgetMatch, BudgetView } from "@/types/budget/budget.types";

export function matchesBudget(budget: BudgetView, entry: BudgetMatch) {
  const { categoryIds, accountIds, tags, current } = budget;

  return (
    entry.date >= current.start &&
    entry.date < current.end &&
    (!categoryIds.length ||
      (entry.categoryId !== null && categoryIds.includes(entry.categoryId))) &&
    (!accountIds.length ||
      (entry.accountId !== null && accountIds.includes(entry.accountId))) &&
    (!tags.length || tags.some((tag) => entry.tags.includes(tag)))
  );
}

export function getBudgetAlert({ name, current }: BudgetView) {
  if (current.status === "ok") {
    return null;
  }

  return current.status === "over"
    ? `${name} budget is over by ${formatMoney(-current.left)}`
    : `${name} budget is ${current.percent}% used, ${formatMoney(current.left)} left`;
}
