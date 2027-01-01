"use client";

import { HistoryRow } from "@/components/history/history-row";
import { Card } from "@/components/ui/card";
import { formatDay } from "@/lib/date/date";
import type {
  HistoryEventView,
  HistoryGraphProps,
} from "@/types/history/history.types";

function groupByDay(events: HistoryEventView[]) {
  const days = new Map<string, HistoryEventView[]>();

  for (const event of events) {
    const items = days.get(event.day);

    if (items) {
      items.push(event);
    } else {
      days.set(event.day, [event]);
    }
  }

  return Array.from(days, ([day, items]) => ({ day, items }));
}

export function HistoryGraph({ events, today }: HistoryGraphProps) {
  const hasConnected = events.some(({ isConnected }) => isConnected);

  return (
    <>
      {hasConnected ? (
        <p className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-sm text-secondary">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-series-1" />
            This app
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-series-2" />
            Connected apps
          </span>
        </p>
      ) : null}
      {groupByDay(events).map(({ day, items }) => (
        <Card
          key={day}
          title={formatDay(day, today)}
          action={
            <span className="text-[13px] text-subtle">
              {items.length} {items.length === 1 ? "change" : "changes"}
            </span>
          }
        >
          <ol className="-my-1">
            {items.map((event, index) => (
              <HistoryRow
                key={event.id}
                event={event}
                isLaneEnd={!items[index - 1]?.isConnected}
                isLaneStart={!items[index + 1]?.isConnected}
              />
            ))}
          </ol>
        </Card>
      ))}
    </>
  );
}
