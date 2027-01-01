"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { ChartTable } from "@/components/analytics/chart-table";
import { Card } from "@/components/ui/card";
import { APP_ROUTES } from "@/constants/app/app.constants";
import {
  HISTORY_ACTIONS,
  HISTORY_LEVELS,
  HISTORY_PAGE_SIZE,
} from "@/constants/history/history.constants";
import { addDays, formatDate } from "@/lib/date/date";
import { toHistoryQuery } from "@/lib/history/history-filters";
import { joinClassNames } from "@/lib/styles/class-names";
import type {
  HistoryActionName,
  HistoryCalendarProps,
} from "@/types/history/history.types";

const LEVEL_CLASSES = [
  "bg-muted",
  "bg-series-1/30",
  "bg-series-1/50",
  "bg-series-1/75",
  "bg-series-1",
];

const WEEKDAYS = ["Mon", "", "Wed", "", "Fri", "", ""];

function describe(day: string, count: number) {
  const date = formatDate(day, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return `${count || "No"} ${count === 1 ? "change" : "changes"} on ${date}`;
}

export function HistoryCalendar({ activity, filters }: HistoryCalendarProps) {
  const { start, end, days, totals } = activity;
  const scroller = useRef<HTMLDivElement>(null);
  const [activeDay, setActiveDay] = useState<string | null>(null);
  const counts = new Map(days.map(({ day, count }) => [day, count]));
  const max = Math.max(1, ...counts.values());
  const shownDay = activeDay ?? filters.day;
  const weeks: string[][] = [];

  for (let week = start; week <= end; week = addDays(week, 7)) {
    weeks.push(
      Array.from({ length: 7 }, (_, index) => addDays(week, index)).filter(
        (day) => day <= end,
      ),
    );
  }

  useEffect(() => {
    scroller.current?.scrollTo({ left: scroller.current.scrollWidth });
  }, []);

  function renderDay(day: string) {
    const count = counts.get(day) ?? 0;
    const level = Math.ceil((count / max) * HISTORY_LEVELS);
    const className = joinClassNames(
      "block size-[11px] rounded-[2px]",
      LEVEL_CLASSES[level],
      day === filters.day && "outline-2 outline-offset-1 outline-foreground",
    );

    return count ? (
      <Link
        key={day}
        href={`${APP_ROUTES.history}${toHistoryQuery({
          ...filters,
          day: day === filters.day ? null : day,
          limit: HISTORY_PAGE_SIZE,
        })}`}
        scroll={false}
        aria-label={describe(day, count)}
        aria-current={day === filters.day ? "true" : undefined}
        onMouseEnter={() => setActiveDay(day)}
        onFocus={() => setActiveDay(day)}
        onBlur={() => setActiveDay(null)}
        className={className}
      />
    ) : (
      <span
        key={day}
        onMouseEnter={() => setActiveDay(day)}
        className={className}
      />
    );
  }

  return (
    <Card>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {(Object.keys(HISTORY_ACTIONS) as HistoryActionName[]).map((action) => (
          <div key={action}>
            <dt className="truncate text-sm text-secondary">
              {HISTORY_ACTIONS[action].label}
            </dt>
            <dd className="text-xl font-semibold">{totals[action]}</dd>
          </div>
        ))}
      </dl>
      <p
        aria-live="polite"
        className="mt-4 h-5 border-t pt-4 text-sm text-secondary box-content"
      >
        {shownDay
          ? describe(shownDay, counts.get(shownDay) ?? 0)
          : "The last 12 months. Pick a day to see it."}
      </p>
      <div
        ref={scroller}
        role="group"
        aria-label="Changes by day"
        onMouseLeave={() => setActiveDay(null)}
        className="scrollbar-none relative mt-2 -mr-4 overflow-x-auto pr-4 pb-1"
      >
        <div className="flex w-max gap-[2px]">
          <div
            aria-hidden="true"
            className="sticky left-0 z-1 grid auto-rows-[11px] gap-[2px] bg-surface pt-4 pr-1.5 text-[10px] leading-[11px] text-subtle"
          >
            {WEEKDAYS.map((name, index) => (
              <span key={index} className="h-[11px]">
                {name}
              </span>
            ))}
          </div>
          {weeks.map((week, index) => {
            const isNewMonth =
              index > 0 &&
              index < weeks.length - 1 &&
              week[0].slice(0, 7) !== weeks[index - 1][0].slice(0, 7);

            return (
              <div key={week[0]} className="w-[11px]">
                <span
                  aria-hidden="true"
                  className="block h-4 text-[10px] leading-[11px] whitespace-nowrap text-subtle"
                >
                  {isNewMonth ? formatDate(week[0], { month: "short" }) : ""}
                </span>
                <div className="grid gap-[2px]">{week.map(renderDay)}</div>
              </div>
            );
          })}
        </div>
      </div>
      <p
        aria-hidden="true"
        className="mt-2 flex items-center justify-end gap-[3px] text-[11px] text-subtle"
      >
        <span className="mr-1">Less</span>
        {LEVEL_CLASSES.map((level) => (
          <span key={level} className={`size-[11px] rounded-[2px] ${level}`} />
        ))}
        <span className="ml-1">More</span>
      </p>
      {days.length ? (
        <ChartTable
          columns={["Day", "Changes"]}
          rows={days.toReversed().map(({ day, count }) => ({
            key: day,
            cells: [
              formatDate(day, {
                day: "numeric",
                month: "short",
                year: "numeric",
              }),
              String(count),
            ],
          }))}
        />
      ) : null}
    </Card>
  );
}
