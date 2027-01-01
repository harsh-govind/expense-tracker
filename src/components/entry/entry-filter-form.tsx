"use client";

import { Form } from "@base-ui/react/form";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, Input } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import {
  ENTRY_SORTS,
  ENTRY_TYPES,
  NO_CATEGORY,
} from "@/constants/entry/entry.constants";
import { addMonths } from "@/lib/date/date";
import { getMonthRange, parseEntryFilters } from "@/lib/entry/entry-filters";
import { parseMoney, toMoneyInput } from "@/lib/money/money";
import type {
  EntryFilterFormProps,
  FilterGroupProps,
} from "@/types/entry/entry.types";

function getDatePresets(today: string) {
  const month = today.slice(0, 7);
  const year = today.slice(0, 4);

  return [
    { label: "This month", ...getMonthRange(month) },
    { label: "Last month", ...getMonthRange(addMonths(month, -1)) },
    {
      label: "Last 3 months",
      from: `${addMonths(month, -2)}-01`,
      to: getMonthRange(month).to,
    },
    { label: "This year", from: `${year}-01-01`, to: `${year}-12-31` },
  ];
}

function FilterGroup({ label, items, value, onChange }: FilterGroupProps) {
  return items.length ? (
    <div role="group" aria-label={label} className="grid grid-cols-1 gap-1.5">
      <span className="text-[13px] font-medium text-secondary">{label}</span>
      <div className="flex flex-wrap gap-2">
        {items.map(({ id, name }) => (
          <Chip
            key={id}
            isSelected={value.includes(id)}
            onClick={() =>
              onChange(
                value.includes(id)
                  ? value.filter((item) => item !== id)
                  : [...value, id],
              )
            }
          >
            {name}
          </Chip>
        ))}
      </div>
    </div>
  ) : null;
}

export function EntryFilterForm({
  filters,
  options,
  today,
  onApply,
}: EntryFilterFormProps) {
  const [draft, setDraft] = useState(filters);
  const [min, setMin] = useState(
    filters.min === null ? "" : toMoneyInput(filters.min),
  );
  const [max, setMax] = useState(
    filters.max === null ? "" : toMoneyInput(filters.max),
  );

  function change(changed: Partial<typeof draft>) {
    setDraft({ ...draft, ...changed });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const least = parseMoney(min);
    const most = parseMoney(max);

    if ((min.trim() && least === null) || (max.trim() && most === null)) {
      toast.error("Enter a valid amount.");
      return;
    }

    const isSwapped = least !== null && most !== null && least > most;
    const isReversed = draft.from && draft.to && draft.from > draft.to;
    onApply({
      ...draft,
      min: isSwapped ? most : least,
      max: isSwapped ? least : most,
      from: isReversed ? draft.to : draft.from,
      to: isReversed ? draft.from : draft.to,
    });
  }

  return (
    <Form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5">
      <Segmented
        label="Type"
        value={draft.type ?? "ALL"}
        options={[{ value: "ALL", label: "All" }, ...ENTRY_TYPES]}
        onChange={(type) => change({ type: type === "ALL" ? null : type })}
      />
      <div className="grid grid-cols-1 gap-2">
        <div className="grid grid-cols-2 gap-3">
          <DatePicker
            label="From"
            placeholder="Any day"
            value={draft.from ?? ""}
            onChange={(from) => change({ from })}
          />
          <DatePicker
            label="To"
            placeholder="Any day"
            value={draft.to ?? ""}
            onChange={(to) => change({ to })}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {getDatePresets(today).map(({ label, from, to }) => {
            const isSelected = draft.from === from && draft.to === to;
            return (
              <Chip
                key={label}
                isSelected={isSelected}
                onClick={() =>
                  change(isSelected ? { from: null, to: null } : { from, to })
                }
              >
                {label}
              </Chip>
            );
          })}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount from">
          <Input
            inputMode="decimal"
            placeholder="Any"
            value={min}
            onChange={(event) => setMin(event.target.value)}
          />
        </Field>
        <Field label="Amount to">
          <Input
            inputMode="decimal"
            placeholder="Any"
            value={max}
            onChange={(event) => setMax(event.target.value)}
          />
        </Field>
      </div>
      <FilterGroup
        label="Categories"
        items={[
          ...options.categories
            .filter(
              ({ type }) =>
                !draft.type || draft.type === "TRANSFER" || type === draft.type,
            )
            .map(({ id, name, type }) => ({
              id,
              name:
                type === "INCOME" && draft.type !== "INCOME"
                  ? `${name} (income)`
                  : name,
            })),
          { id: NO_CATEGORY, name: "No category" },
        ]}
        value={draft.categoryIds}
        onChange={(categoryIds) => change({ categoryIds })}
      />
      <FilterGroup
        label="Accounts"
        items={options.accounts}
        value={draft.accountIds}
        onChange={(accountIds) => change({ accountIds })}
      />
      <FilterGroup
        label="Tags"
        items={options.tags.map(({ id, name }) => ({ id, name: `#${name}` }))}
        value={draft.tagIds}
        onChange={(tagIds) => change({ tagIds })}
      />
      <FilterGroup
        label="People"
        items={options.people}
        value={draft.personIds}
        onChange={(personIds) => change({ personIds })}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Attachments">
          <Select
            value={
              draft.hasAttachment === null
                ? "any"
                : draft.hasAttachment
                  ? "yes"
                  : "no"
            }
            options={[
              { value: "any", label: "Any" },
              { value: "yes", label: "With" },
              { value: "no", label: "Without" },
            ]}
            onChange={(value) =>
              change({
                hasAttachment: value === "any" ? null : value === "yes",
              })
            }
          />
        </Field>
        <Field label="Records">
          <Select
            value={
              draft.isRecord === null ? "any" : draft.isRecord ? "only" : "none"
            }
            options={[
              { value: "any", label: "Any" },
              { value: "none", label: "Without" },
              { value: "only", label: "Only" },
            ]}
            onChange={(value) =>
              change({ isRecord: value === "any" ? null : value === "only" })
            }
          />
        </Field>
      </div>
      <Field label="Sort by">
        <Select
          value={draft.sort}
          options={ENTRY_SORTS}
          onChange={(sort) => change({ sort })}
        />
      </Field>
      <div className="sticky bottom-0 -mx-5 mb-[calc(-1*(env(safe-area-inset-bottom)+1.25rem))] grid grid-cols-2 gap-3 bg-surface px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <Button
          variant="secondary"
          onClick={() =>
            onApply({ ...parseEntryFilters({}), query: filters.query })
          }
        >
          Clear
        </Button>
        <Button type="submit">Show results</Button>
      </div>
    </Form>
  );
}
