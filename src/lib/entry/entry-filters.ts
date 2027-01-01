import {
  ENTRY_MAX_RESULTS,
  ENTRY_PAGE_SIZE,
  ENTRY_SORTS,
  ENTRY_TYPES,
  NO_CATEGORY,
  SEARCH_LENGTH,
} from "@/constants/entry/entry.constants";
import { addDays, addMonths, formatDate, parseDateKey } from "@/lib/date/date";
import { parseId, parseText } from "@/lib/input/input";
import { formatMoney, parseMoney, toMoneyInput } from "@/lib/money/money";
import type {
  EntryFilterOptions,
  EntryFilters,
  FilterChip,
} from "@/types/entry/entry.types";

const LIST_LIMIT = 50;

type Params = Record<string, string | string[] | undefined>;

function parseIds(value: unknown) {
  const ids = parseText(value, 4000)
    .split(",")
    .map((id) => parseId(id.trim()))
    .filter((id) => id !== null);
  return [...new Set(ids)].slice(0, LIST_LIMIT);
}

function parseLimitAmount(value: unknown) {
  return parseMoney(parseText(value, 20));
}

export function getMonthRange(month: string) {
  return {
    from: `${month}-01`,
    to: addDays(`${addMonths(month, 1)}-01`, -1),
  };
}

export function parseEntryFilters(params: Params): EntryFilters {
  const limit = Number(params.limit);
  const month = parseDateKey(`${params.month}-01`)?.slice(0, 7);
  const dates = month
    ? getMonthRange(month)
    : { from: parseDateKey(params.from), to: parseDateKey(params.to) };
  const isReversed = dates.from && dates.to && dates.from > dates.to;
  const min = parseLimitAmount(params.min);
  const max = parseLimitAmount(params.max);
  const isSwapped = min !== null && max !== null && min > max;

  return {
    query: parseText(params.q, SEARCH_LENGTH),
    type: ENTRY_TYPES.find(({ value }) => value === params.type)?.value ?? null,
    accountIds: parseIds(params.account),
    categoryIds: parseIds(params.category),
    tagIds: parseIds(params.tag),
    personIds: parseIds(params.person),
    isRecord:
      params.record === "only" ? true : params.record === "none" ? false : null,
    hasAttachment:
      params.attachment === "yes"
        ? true
        : params.attachment === "no"
          ? false
          : null,
    from: isReversed ? dates.to : dates.from,
    to: isReversed ? dates.from : dates.to,
    min: isSwapped ? max : min,
    max: isSwapped ? min : max,
    sort:
      ENTRY_SORTS.find(({ value }) => value === params.sort)?.value ?? "newest",
    limit: Number.isInteger(limit)
      ? Math.min(Math.max(limit, ENTRY_PAGE_SIZE), ENTRY_MAX_RESULTS)
      : ENTRY_PAGE_SIZE,
  };
}

export function toFilterParams(filters: EntryFilters) {
  const { isRecord, hasAttachment, min, max, sort, limit } = filters;
  const values = {
    q: filters.query,
    type: filters.type,
    from: filters.from,
    to: filters.to,
    min: min === null ? null : toMoneyInput(min),
    max: max === null ? null : toMoneyInput(max),
    category: filters.categoryIds.join(","),
    account: filters.accountIds.join(","),
    tag: filters.tagIds.join(","),
    person: filters.personIds.join(","),
    attachment: hasAttachment === null ? null : hasAttachment ? "yes" : "no",
    record: isRecord === null ? null : isRecord ? "only" : "none",
    sort: sort === "newest" ? null : sort,
    limit: limit === ENTRY_PAGE_SIZE ? null : String(limit),
  };

  return new URLSearchParams(
    Object.entries(values).filter((pair): pair is [string, string] =>
      Boolean(pair[1]),
    ),
  ).toString();
}

export function parseSearch(query: string) {
  const words = query.split(/\s+/).filter(Boolean).slice(0, 10);

  return {
    include: words.filter((word) => !/^-./.test(word)),
    exclude: words
      .filter((word) => /^-./.test(word))
      .map((word) => word.slice(1)),
  };
}

function describeDates(from: string | null, to: string | null) {
  const show = (date: string) =>
    formatDate(date, { day: "numeric", month: "short", year: "numeric" });

  if (from && to) {
    const month = getMonthRange(from.slice(0, 7));

    if (from === month.from && to === month.to) {
      return formatDate(from, { month: "long", year: "numeric" });
    }

    return from === to ? show(from) : `${show(from)} to ${show(to)}`;
  }

  return from ? `From ${show(from)}` : to ? `Until ${show(to)}` : null;
}

function describeAmounts(min: number | null, max: number | null) {
  if (min !== null && max !== null) {
    return min === max
      ? formatMoney(min)
      : `${formatMoney(min)} to ${formatMoney(max)}`;
  }

  return min !== null
    ? `${formatMoney(min)} or more`
    : max !== null
      ? `Up to ${formatMoney(max)}`
      : null;
}

export function getFilterChips(
  filters: EntryFilters,
  options: EntryFilterOptions,
): FilterChip[] {
  const chips: FilterChip[] = [];

  function add(
    key: string,
    label: string | null | undefined,
    without: Partial<EntryFilters>,
  ) {
    if (label) {
      chips.push({ key, label, without });
    }
  }

  function addEach(
    field: "categoryIds" | "accountIds" | "tagIds" | "personIds",
    items: { id: string; name: string }[],
    prefix = "",
  ) {
    for (const id of filters[field]) {
      const name = items.find((item) => item.id === id)?.name;
      add(`${field}-${id}`, `${prefix}${name ?? "Deleted"}`, {
        [field]: filters[field].filter((other) => other !== id),
      });
    }
  }

  add("type", ENTRY_TYPES.find(({ value }) => value === filters.type)?.label, {
    type: null,
  });
  add("dates", describeDates(filters.from, filters.to), {
    from: null,
    to: null,
  });
  add("amounts", describeAmounts(filters.min, filters.max), {
    min: null,
    max: null,
  });
  addEach("categoryIds", [
    { id: NO_CATEGORY, name: "No category" },
    ...options.categories,
  ]);
  addEach("accountIds", options.accounts);
  addEach("tagIds", options.tags, "#");
  addEach("personIds", options.people, "With ");

  if (filters.hasAttachment !== null) {
    add(
      "attachment",
      filters.hasAttachment ? "With attachments" : "No attachments",
      { hasAttachment: null },
    );
  }

  if (filters.isRecord !== null) {
    add("record", filters.isRecord ? "Just records" : "Without records", {
      isRecord: null,
    });
  }

  if (filters.sort !== "newest") {
    add(
      "sort",
      ENTRY_SORTS.find(({ value }) => value === filters.sort)?.label,
      {
        sort: "newest",
      },
    );
  }

  return chips;
}
