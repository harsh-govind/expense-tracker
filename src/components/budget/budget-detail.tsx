"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { BudgetBar } from "@/components/budget/budget-bar";
import { BudgetForm } from "@/components/budget/budget-form";
import { EntryList } from "@/components/entry/entry-list";
import { HistoryLink } from "@/components/history/history-link";
import { PageHeader } from "@/components/layout/page-header";
import { Money, MoneyText } from "@/components/money/money";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Sheet } from "@/components/ui/sheet";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { BUDGET_PERIODS } from "@/constants/budget/budget.constants";
import { ENTRY_PAGE_SIZE } from "@/constants/entry/entry.constants";
import { useAction } from "@/hooks/ui/use-action";
import {
  pauseBudgetAction,
  removeBudgetAction,
} from "@/lib/budget/budget-actions";
import { formatMoney } from "@/lib/money/money";
import { joinClassNames } from "@/lib/styles/class-names";
import type { BudgetDetailProps } from "@/types/budget/budget.types";

export function BudgetDetail({
  budget,
  history,
  selected,
  entries,
  hasMore,
  options,
}: BudgetDetailProps) {
  const router = useRouter();
  const { isPending, run, confirmation } = useAction();
  const [isEditing, setIsEditing] = useState(false);
  const { current, pace, state } = budget;
  const isCurrent = selected.index === current.index;
  const isLive = isCurrent && state === "active";
  const facts = [
    { label: "Spent", value: formatMoney(selected.spent) },
    { label: "Budget", value: formatMoney(selected.limit) },
    selected.carried
      ? {
          label: selected.carried > 0 ? "Carried over" : "Overspent before",
          value: `${selected.carried > 0 ? "+" : "−"}${formatMoney(Math.abs(selected.carried))}`,
        }
      : null,
    isLive && selected.left > 0
      ? { label: "You can spend", value: `${formatMoney(pace.perDay)} a day` }
      : null,
    isLive
      ? {
          label: "Time left",
          value: pace.daysLeft === 1 ? "Last day" : `${pace.daysLeft} days`,
        }
      : null,
    isLive && pace.projected !== null
      ? { label: "At this pace", value: formatMoney(pace.projected) }
      : null,
  ].filter((fact) => fact !== null);

  return (
    <>
      <PageHeader
        title={budget.name}
        backHref={APP_ROUTES.budgets}
        action={
          <Button variant="ghost" onClick={() => setIsEditing(true)}>
            Edit
          </Button>
        }
      />
      <Card>
        <p className="text-sm text-secondary">
          {selected.label}
          {budget.isPaused
            ? " · Paused"
            : state === "upcoming"
              ? " · Not started"
              : isCurrent && state === "ended"
                ? " · Ended"
                : ""}
        </p>
        <p
          className={joinClassNames(
            "text-[32px] font-semibold tracking-tight",
            selected.status === "over" && "text-negative",
          )}
        >
          <Money amount={Math.abs(selected.left)} />{" "}
          {selected.left < 0 ? "over" : "left"}
        </p>
        <div className="mt-3">
          <BudgetBar
            progress={selected}
            elapsed={isLive ? pace.elapsed : null}
          />
        </div>
        <p className="mt-2 text-[13px] text-subtle">
          {selected.percent}% used
          {isLive ? ". The line marks today." : ""}
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 border-t pt-4 sm:grid-cols-3">
          {facts.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-sm text-secondary">{label}</dt>
              <dd className="text-lg font-semibold tabular-nums">
                <MoneyText text={value} />
              </dd>
            </div>
          ))}
        </dl>
      </Card>

      {history.length > 1 ? (
        <Card title="History">
          <ul className="-my-1">
            {history.toReversed().map((period) => (
              <li key={period.index}>
                <Link
                  href={`${APP_ROUTES.budgets}/${budget.id}${period.index === current.index ? "" : `?period=${period.index}`}`}
                  scroll={false}
                  aria-current={
                    period.index === selected.index ? "true" : undefined
                  }
                  className={joinClassNames(
                    "-mx-2 grid gap-2 rounded-xl px-2 py-2.5 hover:bg-muted",
                    period.index === selected.index && "bg-muted",
                  )}
                >
                  <span className="flex justify-between gap-3 text-[15px]">
                    <span className="truncate font-medium">{period.label}</span>
                    <span
                      className={`shrink-0 tabular-nums ${period.status === "over" ? "text-negative" : "text-secondary"}`}
                    >
                      <Money amount={Math.abs(period.left)} />{" "}
                      {period.left < 0 ? "over" : "left"}
                    </span>
                  </span>
                  <BudgetBar progress={period} />
                  <span className="text-[13px] text-subtle tabular-nums">
                    <Money amount={period.spent} /> of{" "}
                    <Money amount={period.available} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card title={`Spending in ${selected.label}`}>
        {entries.length ? (
          <>
            <EntryList entries={entries} today={options.today} />
            {hasMore ? (
              <p className="mt-4 text-[13px] text-subtle">
                Showing the latest {ENTRY_PAGE_SIZE}. See the rest in Activity.
              </p>
            ) : null}
          </>
        ) : (
          <EmptyState
            title="Nothing spent yet"
            description="Expenses that count towards this budget show up here."
          />
        )}
      </Card>

      <Card title="How it works">
        <dl className="grid gap-2 text-[15px]">
          {[
            ["Counts", budget.scope],
            [
              "Repeats",
              BUDGET_PERIODS.find(({ value }) => value === budget.period)
                ?.label ?? "",
            ],
            ["Carry over", budget.rollsOver ? "On" : "Off"],
            [
              "Warning",
              budget.alertAt === null
                ? "Only when it's over"
                : `At ${budget.alertAt}%`,
            ],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6">
              <dt className="shrink-0 text-secondary">{label}</dt>
              <dd className="min-w-0 text-right wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 grid grid-cols-2 gap-2 border-t pt-4">
          <Button
            variant="secondary"
            disabled={isPending}
            onClick={() =>
              run(() => pauseBudgetAction(budget.id, !budget.isPaused))
            }
          >
            {budget.isPaused ? "Resume" : "Pause"}
          </Button>
          <Button
            variant="danger"
            disabled={isPending}
            onClick={() =>
              run(
                () => removeBudgetAction(budget.id),
                () => router.replace(APP_ROUTES.budgets),
                `Delete the ${budget.name} budget? Your entries stay.`,
              )
            }
          >
            Delete
          </Button>
        </div>
      </Card>
      <HistoryLink itemId={budget.id} />
      <Sheet
        title="Edit budget"
        isOpen={isEditing}
        onClose={() => setIsEditing(false)}
      >
        <BudgetForm
          budget={budget}
          options={options}
          onDone={() => setIsEditing(false)}
        />
      </Sheet>
      <ConfirmDialog {...confirmation} />
    </>
  );
}
