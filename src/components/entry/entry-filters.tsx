"use client";

import { Form } from "@base-ui/react/form";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Icon } from "@/components/icon/icon";
import { Input } from "@/components/ui/field";
import { PlainButton } from "@/components/ui/plain-button";
import { Select } from "@/components/ui/select";
import { ENTRY_TYPES } from "@/constants/entry/entry.constants";
import { formatDate } from "@/lib/date/date";
import type { EntryFiltersProps } from "@/types/entry/entry.types";

const SELECT_CLASSES = "w-auto! max-w-44 shrink-0";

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
  const [query, setQuery] = useState(filters.query ?? "");
  const [isPending, startTransition] = useTransition();
  const hasFilters = Boolean(
    filters.query ||
      filters.type ||
      filters.accountId ||
      filters.categoryId ||
      filters.tagId ||
      filters.isRecord !== null ||
      filters.month,
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function apply(changed: Record<string, string> = {}) {
    if (!form.current) {
      return;
    }

    const params = new URLSearchParams();

    for (const [key, value] of Object.entries({
      ...Object.fromEntries(new FormData(form.current)),
      ...changed,
    })) {
      if (typeof value === "string" && value.trim()) {
        params.set(key, value.trim());
      }
    }

    startTransition(() => {
      router.replace(`${pathname}?${params}`, { scroll: false });
    });
  }

  return (
    <Form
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
          enterKeyHint="search"
          autoComplete="off"
          aria-label="Search"
          placeholder="Search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => apply(), 300);
          }}
          className="px-10.5"
        />
        {query ? (
          <PlainButton
            aria-label="Clear search"
            onClick={() => {
              window.clearTimeout(timer.current);
              setQuery("");
              apply({ q: "" });
            }}
            className="absolute top-0 right-0 flex size-11 items-center justify-center text-subtle hover:text-foreground"
          >
            <Icon name="close" className="size-4" />
          </PlainButton>
        ) : null}
      </div>
      <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 md:mx-0 md:flex-wrap md:px-0">
        <Select
          name="month"
          aria-label="Month"
          defaultValue={filters.month ?? ""}
          options={[
            { value: "", label: "All time" },
            ...months.map((month) => ({
              value: month,
              label: formatDate(`${month}-01`, {
                month: "short",
                year: "numeric",
              }),
            })),
          ]}
          onChange={(month) => apply({ month })}
          className={SELECT_CLASSES}
        />
        <Select
          name="type"
          aria-label="Type"
          defaultValue={filters.type ?? ""}
          options={[{ value: "", label: "All types" }, ...ENTRY_TYPES]}
          onChange={(type) => apply({ type })}
          className={SELECT_CLASSES}
        />
        <Select
          name="category"
          aria-label="Category"
          defaultValue={filters.categoryId ?? ""}
          options={[
            { value: "", label: "All categories" },
            ...categories.map(({ id, name, type }) => ({
              value: id,
              label: type === "INCOME" ? `${name} (income)` : name,
            })),
          ]}
          onChange={(category) => apply({ category })}
          className={SELECT_CLASSES}
        />
        <Select
          name="account"
          aria-label="Account"
          defaultValue={filters.accountId ?? ""}
          options={[
            { value: "", label: "All accounts" },
            ...accounts.map(({ id, name }) => ({ value: id, label: name })),
          ]}
          onChange={(account) => apply({ account })}
          className={SELECT_CLASSES}
        />
        {tags.length ? (
          <Select
            name="tag"
            aria-label="Tag"
            defaultValue={filters.tagId ?? ""}
            options={[
              { value: "", label: "All tags" },
              ...tags.map(({ id, name }) => ({ value: id, label: `#${name}` })),
            ]}
            onChange={(tag) => apply({ tag })}
            className={SELECT_CLASSES}
          />
        ) : null}
        <Select
          name="record"
          aria-label="Records"
          defaultValue={
            filters.isRecord === null ? "" : filters.isRecord ? "only" : "none"
          }
          options={[
            { value: "", label: "With records" },
            { value: "none", label: "Without records" },
            { value: "only", label: "Just records" },
          ]}
          onChange={(record) => apply({ record })}
          className={SELECT_CLASSES}
        />
        {hasFilters ? (
          <a
            href={pathname}
            className="flex min-h-11 shrink-0 items-center px-2 text-sm font-medium text-secondary underline underline-offset-4"
          >
            Clear
          </a>
        ) : null}
      </div>
    </Form>
  );
}
