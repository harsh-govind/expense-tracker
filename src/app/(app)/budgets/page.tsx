import type { Metadata } from "next";

import { BudgetManager } from "@/components/budget/budget-manager";
import { requireUser } from "@/services/auth/session.service";
import {
  getBudgetFormOptions,
  getBudgets,
} from "@/services/budget/budget.service";

export const metadata: Metadata = {
  title: "Budgets",
};

export default async function BudgetsPage() {
  const user = await requireUser();
  const [budgets, options] = await Promise.all([
    getBudgets(user.id),
    getBudgetFormOptions(user.id),
  ]);

  return <BudgetManager budgets={budgets} options={options} />;
}
