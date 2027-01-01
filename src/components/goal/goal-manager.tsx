"use client";

import Link from "next/link";
import { useState } from "react";

import { GoalBar } from "@/components/goal/goal-bar";
import { GoalForm } from "@/components/goal/goal-form";
import { Icon } from "@/components/icon/icon";
import { IconTile } from "@/components/icon/icon-tile";
import { PageHeader } from "@/components/layout/page-header";
import { Money, MoneyText } from "@/components/money/money";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { Sheet } from "@/components/ui/sheet";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { formatMoney } from "@/lib/money/money";
import type { GoalManagerProps } from "@/types/goal/goal.types";

export function GoalManager({ goals, today }: GoalManagerProps) {
  const [isAdding, setIsAdding] = useState(false);

  return (
    <>
      <PageHeader
        title="Goals"
        backHref={APP_ROUTES.home}
        action={
          <Button variant="secondary" onClick={() => setIsAdding(true)}>
            <Icon name="plus" />
            Add
          </Button>
        }
      />
      <Card>
        {goals.length ? (
          <ul className="-my-2">
            {goals.map((goal) => (
              <li key={goal.id}>
                <Link
                  href={`${APP_ROUTES.goals}/${goal.id}`}
                  className="-mx-2 flex items-start gap-3 rounded-xl px-2 py-3 hover:bg-muted"
                >
                  <IconTile name={goal.icon} tone={goal.tone} />
                  <span className="grid min-w-0 flex-1 gap-2">
                    <span className="flex justify-between gap-3 text-[15px] font-medium">
                      <span className="truncate">{goal.name}</span>
                      <span className="shrink-0 tabular-nums">
                        <MoneyText
                          text={
                            goal.left
                              ? `${formatMoney(goal.left)} to go`
                              : "Reached"
                          }
                        />
                      </span>
                    </span>
                    <GoalBar goal={goal} />
                    <span className="flex flex-wrap justify-between gap-x-3 text-[13px] text-subtle tabular-nums">
                      <span>
                        <Money amount={goal.saved} /> of{" "}
                        <Money amount={goal.target} />
                      </span>
                      <span>
                        <MoneyText
                          text={
                            goal.perMonth
                              ? `${formatMoney(goal.perMonth)} a month`
                              : `${goal.percent}%`
                          }
                        />
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="Save for something"
            description="Set an amount and a date, then add money as you put it aside."
            action={
              <Button onClick={() => setIsAdding(true)}>
                <Icon name="plus" />
                Add goal
              </Button>
            }
          />
        )}
      </Card>
      <Sheet
        title="Add goal"
        isOpen={isAdding}
        onClose={() => setIsAdding(false)}
      >
        <GoalForm goal={null} today={today} onDone={() => setIsAdding(false)} />
      </Sheet>
    </>
  );
}
