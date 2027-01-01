"use client";

import Link from "next/link";

import { Icon } from "@/components/icon/icon";
import { IconTile } from "@/components/icon/icon-tile";
import { PageHeader } from "@/components/layout/page-header";
import { Money } from "@/components/money/money";
import { UpcomingList } from "@/components/recurring/upcoming-list";
import { buttonClassName } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { APP_ROUTES } from "@/constants/app/app.constants";
import {
  RECURRING_PERIODS,
  UPCOMING_DAYS,
} from "@/constants/recurring/recurring.constants";
import type {
  RecurringManagerProps,
  RecurringView,
} from "@/types/recurring/recurring.types";

function getNote({
  isPaused,
  lastError,
  nextOn,
  period,
  detail,
}: RecurringView) {
  if (lastError) {
    return lastError;
  }

  const state = isPaused ? "Paused" : nextOn ? null : "Ended";
  const label = RECURRING_PERIODS.find(({ value }) => value === period)?.label;
  return [state, label, detail].filter(Boolean).join(" · ");
}

export function RecurringManager({
  items,
  upcoming,
  today,
}: RecurringManagerProps) {
  return (
    <>
      <PageHeader
        title="Recurring"
        backHref={APP_ROUTES.home}
        action={
          <Link
            href={`${APP_ROUTES.recurring}/new`}
            className={buttonClassName("secondary")}
          >
            <Icon name="plus" />
            Add
          </Link>
        }
      />
      <Card title="Coming up">
        {upcoming.length ? (
          <UpcomingList items={upcoming} today={today} hasActions />
        ) : (
          <EmptyState
            title="Nothing coming up"
            description={`Rent, subscriptions, salary and card bills due in the next ${UPCOMING_DAYS} days show up here.`}
          />
        )}
      </Card>
      {items.length ? (
        <Card title="All recurring">
          <ul className="-my-1">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  href={`${APP_ROUTES.recurring}/${item.id}`}
                  className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-muted"
                >
                  <IconTile name={item.icon} tone={item.tone} />
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate text-[15px] font-medium">
                      {item.title}
                    </span>
                    <span
                      className={`truncate text-[13px] ${item.lastError ? "text-negative" : "text-subtle"}`}
                    >
                      {getNote(item)}
                    </span>
                  </span>
                  <span className="shrink-0 text-[15px] font-medium tabular-nums">
                    <Money amount={item.amount} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </>
  );
}
