"use client";

import { useState } from "react";

import { BudgetForm } from "@/components/budget/budget-form";
import { BudgetRow } from "@/components/budget/budget-row";
import { Icon } from "@/components/icon/icon";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { Sheet } from "@/components/ui/sheet";
import { APP_ROUTES } from "@/constants/app/app.constants";
import type {
  BudgetManagerProps,
  BudgetView,
} from "@/types/budget/budget.types";

export function BudgetManager({ budgets, options }: BudgetManagerProps) {
  const [isAdding, setIsAdding] = useState(false);
  const running = budgets.filter(
    ({ state, isPaused }) => state === "active" && !isPaused,
  );
  const sections = [
    { title: "Now", items: running },
    {
      title: "Coming up",
      items: budgets.filter(
        ({ state, isPaused }) => state === "upcoming" && !isPaused,
      ),
    },
    {
      title: "Paused",
      items: budgets.filter(
        ({ state, isPaused }) => state !== "ended" && isPaused,
      ),
    },
    {
      title: "Ended",
      items: budgets.filter(({ state }) => state === "ended"),
    },
  ].filter(({ items }) => items.length);

  function renderBudget(budget: BudgetView) {
    return (
      <li key={budget.id}>
        <BudgetRow budget={budget} />
      </li>
    );
  }

  return (
    <>
      <PageHeader
        title="Budgets"
        backHref={APP_ROUTES.home}
        action={
          <Button variant="secondary" onClick={() => setIsAdding(true)}>
            <Icon name="plus" />
            Add
          </Button>
        }
      />
      {sections.map(({ title, items }) => (
        <Card key={title} title={title}>
          <ul className="-my-2">{items.map(renderBudget)}</ul>
        </Card>
      ))}
      {budgets.length ? null : (
        <Card>
          <EmptyState
            title="Set your first budget"
            description="Cap all your spending, or just a category, tag or account. It can repeat every week, month or year."
            action={
              <Button onClick={() => setIsAdding(true)}>
                <Icon name="plus" />
                Add budget
              </Button>
            }
          />
        </Card>
      )}
      <Sheet
        title="Add budget"
        isOpen={isAdding}
        onClose={() => setIsAdding(false)}
      >
        <BudgetForm
          budget={null}
          options={options}
          onDone={() => setIsAdding(false)}
        />
      </Sheet>
    </>
  );
}
