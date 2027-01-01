"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Icon } from "@/components/icon/icon";
import { RemovableChip } from "@/components/ui/chip";
import { Input } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { APP_ROUTES } from "@/constants/app/app.constants";
import {
  HISTORY_ACTIONS,
  HISTORY_AREAS,
  HISTORY_PAGE_SIZE,
  HISTORY_SOURCES,
} from "@/constants/history/history.constants";
import { formatDate } from "@/lib/date/date";
import { toHistoryQuery } from "@/lib/history/history-filters";
import type {
  HistoryActionName,
  HistoryArea,
  HistoryFilters as Filters,
  HistoryFiltersProps,
} from "@/types/history/history.types";

const SELECT_CLASSES = "w-auto! max-w-48 shrink-0";

const AREAS = (Object.keys(HISTORY_AREAS) as HistoryArea[]).map((value) => ({
  value,
  label: HISTORY_AREAS[value].label,
}));

const ACTIONS = (Object.keys(HISTORY_ACTIONS) as HistoryActionName[])
  .filter((value) => value !== "ACCESS")
  .map((value) => ({ value, label: HISTORY_ACTIONS[value].label }));

export function HistoryFilters({ filters }: HistoryFiltersProps) {
  const router = useRouter();
  const timer = useRef<number | undefined>(undefined);
  const [query, setQuery] = useState(filters.query);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function apply(changed: Partial<Filters>) {
    window.clearTimeout(timer.current);
    router.replace(
      `${APP_ROUTES.history}${toHistoryQuery({
        ...filters,
        query,
        limit: HISTORY_PAGE_SIZE,
        ...changed,
      })}`,
      { scroll: false },
    );
  }

  return (
    <div className="grid grid-cols-1 gap-2">
      <div className="relative">
        <Icon
          name="search"
          className="pointer-events-none absolute top-3 left-3.5 size-5 text-subtle"
        />
        <Input
          aria-label="Search history"
          placeholder="Search by name"
          enterKeyHint="search"
          autoComplete="off"
          value={query}
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(
              () => apply({ query: next.trim() }),
              300,
            );
          }}
          className="pl-10.5"
        />
      </div>
      <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 md:mx-0 md:flex-wrap md:px-0">
        <Select
          aria-label="What"
          value={filters.area ?? ""}
          options={[{ value: "", label: "Everything" }, ...AREAS]}
          onChange={(area) =>
            apply({ area: area || null, action: null, itemId: null })
          }
          className={SELECT_CLASSES}
        />
        {filters.area === "ACCESS" ? null : (
          <Select
            aria-label="Change"
            value={filters.action ?? ""}
            options={[{ value: "", label: "All changes" }, ...ACTIONS]}
            onChange={(action) => apply({ action: action || null })}
            className={SELECT_CLASSES}
          />
        )}
        <Select
          aria-label="Made by"
          value={filters.source ?? ""}
          options={[{ value: "", label: "Made anywhere" }, ...HISTORY_SOURCES]}
          onChange={(source) => apply({ source: source || null })}
          className={SELECT_CLASSES}
        />
        {toHistoryQuery(filters) ? (
          <Link
            href={APP_ROUTES.history}
            onClick={() => setQuery("")}
            className="flex min-h-11 shrink-0 items-center px-2 text-sm font-medium text-secondary underline underline-offset-4"
          >
            Clear
          </Link>
        ) : null}
      </div>
      {filters.itemId || filters.day ? (
        <div className="flex flex-wrap gap-2">
          {filters.itemId ? (
            <RemovableChip
              label="One item"
              onRemove={() => apply({ itemId: null })}
            />
          ) : null}
          {filters.day ? (
            <RemovableChip
              label={formatDate(filters.day, {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
              onRemove={() => apply({ day: null })}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
