"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

import { Icon } from "@/components/icon/icon";
import { Input, Select } from "@/components/ui/field";
import { ENTRY_TYPES } from "@/constants/entry/entry.constants";
import { formatDate } from "@/lib/date/date";
import type { EntryFiltersProps } from "@/types/entry/entry.types";

const SELECT_CLASSES = "max-w-44 shrink-0";

export function EntryFilters({
  filters,
  months,
  accounts,
  categories,
  tags,
}: EntryFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [isPending, startTransition] = useTransition();
  const hasFilters = Boolean(
    filters.query ||
      filters.type ||
      filters.accountId ||
      filters.categoryId ||
      filters.tagId ||
      filters.month,
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function apply() {
    if (!form.current) {
      return;
    }

    const params = new URLSearchParams();

    for (const [key, value] of new FormData(form.current)) {
      if (typeof value === "string" && value.trim()) {
        params.set(key, value.trim());
      }
    }

    startTransition(() => {
      router.replace(`${pathname}?${params}`, { scroll: false });
    });
  }

  return (
    <form
      ref={form}
      aria-busy={isPending}
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
      className="grid grid-cols-1 gap-2"
    >
      <div className="relative">
        <Icon
          name="search"
          className="pointer-events-none absolute top-3 left-3.5 size-5 text-subtle"
        />
        <Input
          name="q"
          type="search"
          aria-label="Search"
          placeholder="Search"
          defaultValue={filters.query}
          onChange={() => {
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(apply, 300);
          }}
          className="pl-10.5"
        />
      </div>
      <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 md:mx-0 md:flex-wrap md:px-0">
        <Select
          name="month"
          aria-label="Month"
          defaultValue={filters.month ?? ""}
          onChange={apply}
          className={SELECT_CLASSES}
        >
          <option value="">All time</option>
          {months.map((month) => (
            <option key={month} value={month}>
              {formatDate(`${month}-01`, { month: "short", year: "numeric" })}
            </option>
          ))}
        </Select>
        <Select
          name="type"
          aria-label="Type"
          defaultValue={filters.type ?? ""}
          onChange={apply}
          className={SELECT_CLASSES}
        >
          <option value="">All types</option>
          {ENTRY_TYPES.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Select
          name="category"
          aria-label="Category"
          defaultValue={filters.categoryId ?? ""}
          onChange={apply}
          className={SELECT_CLASSES}
        >
          <option value="">All categories</option>
          {categories.map(({ id, name, type }) => (
            <option key={id} value={id}>
              {name}
              {type === "INCOME" ? " (income)" : ""}
            </option>
          ))}
        </Select>
        <Select
          name="account"
          aria-label="Account"
          defaultValue={filters.accountId ?? ""}
          onChange={apply}
          className={SELECT_CLASSES}
        >
          <option value="">All accounts</option>
          {accounts.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
        {tags.length ? (
          <Select
            name="tag"
            aria-label="Tag"
            defaultValue={filters.tagId ?? ""}
            onChange={apply}
            className={SELECT_CLASSES}
          >
            <option value="">All tags</option>
            {tags.map(({ id, name }) => (
              <option key={id} value={id}>
                #{name}
              </option>
            ))}
          </Select>
        ) : null}
        {hasFilters ? (
          <a
            href={pathname}
            className="flex min-h-11 shrink-0 items-center px-2 text-sm font-medium text-secondary underline underline-offset-4"
          >
            Clear
          </a>
        ) : null}
      </div>
    </form>
  );
}
