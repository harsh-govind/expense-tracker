"use client";

import { Form } from "@base-ui/react/form";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { EntryFilterForm } from "@/components/entry/entry-filter-form";
import { Icon } from "@/components/icon/icon";
import { Button } from "@/components/ui/button";
import { RemovableChip } from "@/components/ui/chip";
import { Input } from "@/components/ui/field";
import { PlainButton } from "@/components/ui/plain-button";
import { Sheet } from "@/components/ui/sheet";
import { SEARCH_LENGTH } from "@/constants/entry/entry.constants";
import { getFilterChips, toFilterParams } from "@/lib/entry/entry-filters";
import type {
  EntryFilters as Filters,
  EntryFiltersProps,
} from "@/types/entry/entry.types";

export function EntryFilters({ filters, options, today }: EntryFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const timer = useRef<number | undefined>(undefined);
  const [query, setQuery] = useState(filters.query);
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const chips = getFilterChips(filters, options);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function apply(changed: Partial<Filters>) {
    window.clearTimeout(timer.current);
    const params = toFilterParams({ ...filters, query, ...changed });
    startTransition(() => {
      router.replace(params ? `${pathname}?${params}` : pathname, {
        scroll: false,
      });
    });
  }

  function search(text: string) {
    setQuery(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => apply({ query: text.trim() }),
      text ? 300 : 0,
    );
  }

  return (
    <div aria-busy={isPending} className="grid grid-cols-1 gap-2">
      <div className="flex gap-2">
        <Form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            apply({ query: query.trim() });
          }}
          className="relative min-w-0 flex-1"
        >
          <Icon
            name="search"
            className="pointer-events-none absolute top-3 left-3.5 size-5 text-subtle"
          />
          <Input
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Search"
            placeholder="Name, note, person or amount"
            maxLength={SEARCH_LENGTH}
            value={query}
            onChange={(event) => search(event.target.value)}
            className="px-10.5"
          />
          {query ? (
            <PlainButton
              aria-label="Clear search"
              onClick={() => search("")}
              className="absolute top-0 right-0 flex size-11 items-center justify-center text-subtle hover:text-foreground"
            >
              <Icon name="close" className="size-4" />
            </PlainButton>
          ) : null}
        </Form>
        <Button
          variant="secondary"
          aria-label={
            chips.length ? `Filters, ${chips.length} in use` : "Filters"
          }
          onClick={() => setIsOpen(true)}
        >
          <Icon name="settings" />
          {chips.length || null}
        </Button>
      </div>
      {chips.length ? (
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 md:mx-0 md:flex-wrap md:px-0">
          {chips.map(({ key, label, without }) => (
            <RemovableChip
              key={key}
              label={label}
              onRemove={() => apply(without)}
            />
          ))}
        </div>
      ) : null}
      <Sheet title="Filters" isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <EntryFilterForm
          filters={filters}
          options={options}
          today={today}
          onApply={(next) => {
            setIsOpen(false);
            apply({ ...next, query: query.trim() });
          }}
        />
      </Sheet>
    </div>
  );
}
