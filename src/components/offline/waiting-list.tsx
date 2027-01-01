"use client";

import { Icon } from "@/components/icon/icon";
import { Money } from "@/components/money/money";
import { PlainButton } from "@/components/ui/plain-button";
import { formatDate } from "@/lib/date/date";
import type { WaitingListProps } from "@/types/offline/offline.types";

export function WaitingList({ entries, onRemove }: WaitingListProps) {
  return (
    <ul className="-my-1 divide-y">
      {entries.map(({ key, input, error }) => (
        <li key={key} className="flex items-center gap-3 py-2">
          <span className="grid min-w-0 flex-1">
            <span className="truncate text-[15px] font-medium">
              {String(input.title || "Entry")}
            </span>
            <span
              className={`text-[13px] ${error ? "text-negative" : "text-subtle"}`}
            >
              {error ??
                formatDate(String(input.date), {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
            </span>
          </span>
          <span className="text-[15px] font-medium tabular-nums">
            <Money amount={Number(input.amount)} />
          </span>
          <PlainButton
            aria-label={`Delete ${String(input.title || "entry")}`}
            onClick={() => onRemove(key)}
            className="-mr-2 flex size-11 items-center justify-center rounded-full text-subtle hover:bg-muted"
          >
            <Icon name="trash" className="size-4.5" />
          </PlainButton>
        </li>
      ))}
    </ul>
  );
}
