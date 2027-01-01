"use client";

import Link from "next/link";

import { IconTile } from "@/components/icon/icon-tile";
import { Money } from "@/components/money/money";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/ui/use-action";
import { formatUpcoming } from "@/lib/date/date";
import {
  addNextEntryAction,
  skipNextEntryAction,
} from "@/lib/recurring/recurring-actions";
import type { UpcomingListProps } from "@/types/recurring/recurring.types";

export function UpcomingList({
  items,
  today,
  hasActions = false,
}: UpcomingListProps) {
  const { isPending, run } = useAction();

  return (
    <ul className="-my-1">
      {items.map((item) => (
        <li key={item.key} className="py-2">
          <Link
            href={item.href}
            className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-1 hover:bg-muted"
          >
            <IconTile name={item.icon} tone={item.tone} />
            <span className="grid min-w-0 flex-1">
              <span className="truncate text-[15px] font-medium">
                {item.title}
              </span>
              <span
                className={`truncate text-[13px] ${item.date < today ? "text-negative" : "text-subtle"}`}
              >
                {formatUpcoming(item.date, today)}
              </span>
            </span>
            <span
              className={`shrink-0 text-[15px] font-medium tabular-nums ${item.type === "INCOME" ? "text-positive" : ""}`}
            >
              {item.type === "INCOME" ? "+" : ""}
              <Money amount={item.amount} />
            </span>
          </Link>
          {hasActions && item.recurringId && item.isNext ? (
            <div className="mt-1 flex gap-2 pl-14">
              <Button
                variant="secondary"
                disabled={isPending}
                onClick={() => run(() => addNextEntryAction(item.recurringId!))}
              >
                Add now
              </Button>
              <Button
                variant="ghost"
                disabled={isPending}
                onClick={() =>
                  run(() => skipNextEntryAction(item.recurringId!))
                }
              >
                Skip
              </Button>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
