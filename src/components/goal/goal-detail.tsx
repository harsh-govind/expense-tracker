"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { GoalBar } from "@/components/goal/goal-bar";
import { GoalDepositForm } from "@/components/goal/goal-deposit-form";
import { GoalForm } from "@/components/goal/goal-form";
import { HistoryLink } from "@/components/history/history-link";
import { Icon } from "@/components/icon/icon";
import { PageHeader } from "@/components/layout/page-header";
import { Money, MoneyText } from "@/components/money/money";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PlainButton } from "@/components/ui/plain-button";
import { Sheet } from "@/components/ui/sheet";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { useAmountsHidden } from "@/hooks/money/use-amounts-hidden";
import { useAction } from "@/hooks/ui/use-action";
import { formatDate, formatDay } from "@/lib/date/date";
import {
  removeGoalAction,
  removeGoalDepositAction,
} from "@/lib/goal/goal-actions";
import { formatMoney } from "@/lib/money/money";
import type { GoalDetailProps } from "@/types/goal/goal.types";

const SHEET_TITLES = {
  add: "Add money",
  take: "Take money out",
  edit: "Edit goal",
} as const;

export function GoalDetail({ goal, today }: GoalDetailProps) {
  const router = useRouter();
  const { isPending, run, confirmation } = useAction();
  const [sheet, setSheet] = useState<keyof typeof SHEET_TITLES | null>(null);
  const isHidden = useAmountsHidden();
  const close = () => setSheet(null);
  const date = goal.targetOn
    ? formatDate(goal.targetOn, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <>
      <PageHeader
        title={goal.name}
        backHref={APP_ROUTES.goals}
        action={
          <Button variant="ghost" onClick={() => setSheet("edit")}>
            Edit
          </Button>
        }
      />
      <Card>
        <p className="text-sm text-secondary">
          Saved of <Money amount={goal.target} />
        </p>
        <p className="text-[32px] font-semibold tracking-tight">
          <Money amount={goal.saved} />
        </p>
        <div className="mt-3">
          <GoalBar goal={goal} />
        </div>
        <p className="mt-2 text-sm text-secondary">
          <MoneyText
            text={
              goal.left
                ? goal.perMonth
                  ? `Save ${formatMoney(goal.perMonth)} a month to reach it by ${date}.`
                  : `${formatMoney(goal.left)} to go${date ? `. The date was ${date}` : ""}.`
                : "You reached it."
            }
          />
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button onClick={() => setSheet("add")}>Add money</Button>
          <Button
            variant="secondary"
            disabled={goal.saved <= 0}
            onClick={() => setSheet("take")}
          >
            Take out
          </Button>
        </div>
      </Card>
      <Card title="Money in and out">
        {goal.deposits.length ? (
          <ul className="-my-1 divide-y">
            {goal.deposits.map(({ id, amount, date: day, note }) => (
              <li key={id} className="flex items-center gap-3 py-2">
                <span className="grid min-w-0 flex-1">
                  <span className="truncate text-[15px] font-medium">
                    {note || (amount > 0 ? "Added" : "Taken out")}
                  </span>
                  <span className="text-[13px] text-subtle">
                    {formatDay(day, today)}
                  </span>
                </span>
                <span
                  className={`text-[15px] font-medium tabular-nums ${amount > 0 ? "text-positive" : ""}`}
                >
                  {amount > 0 ? "+" : "−"}
                  <Money amount={Math.abs(amount)} />
                </span>
                <PlainButton
                  aria-label={
                    isHidden
                      ? "Delete this amount"
                      : `Delete ${formatMoney(Math.abs(amount))}`
                  }
                  disabled={isPending}
                  onClick={() =>
                    run(
                      () => removeGoalDepositAction(goal.id, id),
                      undefined,
                      "Delete this?",
                    )
                  }
                  className="-mr-2 flex size-11 items-center justify-center rounded-full text-subtle hover:bg-muted"
                >
                  <Icon name="trash" className="size-4.5" />
                </PlainButton>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="Nothing saved yet"
            description="Add money whenever you put some aside."
          />
        )}
      </Card>
      <Button
        variant="danger"
        disabled={isPending}
        onClick={() =>
          run(
            () => removeGoalAction(goal.id),
            () => router.replace(APP_ROUTES.goals),
            `Delete the ${goal.name} goal?`,
          )
        }
      >
        Delete goal
      </Button>
      <HistoryLink itemId={goal.id} />
      <Sheet
        title={SHEET_TITLES[sheet ?? "add"]}
        isOpen={sheet !== null}
        onClose={close}
      >
        {sheet === "edit" ? (
          <GoalForm goal={goal} today={today} onDone={close} />
        ) : (
          <GoalDepositForm
            goalId={goal.id}
            today={today}
            isWithdrawal={sheet === "take"}
            onDone={close}
          />
        )}
      </Sheet>
      <ConfirmDialog {...confirmation} />
    </>
  );
}
