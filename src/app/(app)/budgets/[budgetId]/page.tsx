import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BudgetDetail } from "@/components/budget/budget-detail";
import { requireUser } from "@/services/auth/session.service";
import {
  getBudget,
  getBudgetFormOptions,
} from "@/services/budget/budget.service";
import { listBudgetEntries } from "@/services/entry/entry.service";
import type { BudgetPageProps } from "@/types/budget/budget.types";

export const metadata: Metadata = {
  title: "Budget",
};

export default async function BudgetPage({
  params,
  searchParams,
}: BudgetPageProps) {
  const [{ budgetId }, { period }, user] = await Promise.all([
    params,
    searchParams,
    requireUser(),
  ]);
  const [found, options] = await Promise.all([
    getBudget(user.id, budgetId),
    getBudgetFormOptions(user.id),
  ]);

  if (!found) {
    notFound();
  }

  const { budget, history } = found;
  const selected =
    history.find(({ index }) => String(index) === period) ?? budget.current;
  const { entries, hasMore } = await listBudgetEntries(
    user.id,
    budget,
    selected,
  );

  return (
    <BudgetDetail
      budget={budget}
      history={history}
      selected={selected}
      entries={entries}
      hasMore={hasMore}
      options={options}
    />
  );
}
