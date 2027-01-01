import Link from "next/link";

import { BudgetRow } from "@/components/budget/budget-row";
import { Card } from "@/components/ui/card";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { BUDGET_HOME_COUNT } from "@/constants/budget/budget.constants";
import type { HomeBudgetsProps } from "@/types/budget/budget.types";

export function HomeBudgets({ budgets }: HomeBudgetsProps) {
  const running = budgets
    .filter(({ state, isPaused }) => state === "active" && !isPaused)
    .sort((a, b) => b.current.percent - a.current.percent)
    .slice(0, BUDGET_HOME_COUNT);

  return (
    <Card
      title="Budgets"
      action={
        <Link
          href={APP_ROUTES.budgets}
          className="text-sm font-medium text-secondary underline underline-offset-4"
        >
          {budgets.length ? "See all" : "Set a budget"}
        </Link>
      }
    >
      {running.length ? (
        <ul className="-my-2">
          {running.map((budget) => (
            <li key={budget.id}>
              <BudgetRow budget={budget} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-secondary">
          {budgets.length
            ? "No budgets are running right now."
            : "Cap what you spend each week, month or year."}
        </p>
      )}
    </Card>
  );
}
