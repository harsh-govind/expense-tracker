import {
  HISTORY_ACTIONS,
  HISTORY_AREAS,
  HISTORY_MAX_RESULTS,
  HISTORY_PAGE_SIZE,
  HISTORY_SOURCES,
} from "@/constants/history/history.constants";
import { parseDateKey } from "@/lib/date/date";
import { parseId, parseText } from "@/lib/input/input";
import type {
  HistoryActionName,
  HistoryArea,
  HistoryFilters,
} from "@/types/history/history.types";

export function parseHistoryFilters(
  params: Record<string, string | string[] | undefined>,
): HistoryFilters {
  const limit = Number(params.limit);

  return {
    query: parseText(params.q, 80),
    area:
      (Object.keys(HISTORY_AREAS) as HistoryArea[]).find(
        (area) => area === params.area,
      ) ?? null,
    action:
      (Object.keys(HISTORY_ACTIONS) as HistoryActionName[]).find(
        (action) => action === params.action,
      ) ?? null,
    source:
      HISTORY_SOURCES.find(({ value }) => value === params.source)?.value ??
      null,
    itemId: parseId(params.item),
    day: parseDateKey(params.day),
    limit: Number.isInteger(limit)
      ? Math.min(Math.max(limit, HISTORY_PAGE_SIZE), HISTORY_MAX_RESULTS)
      : HISTORY_PAGE_SIZE,
  };
}

export function toHistoryQuery({
  query,
  area,
  action,
  source,
  itemId,
  day,
  limit,
}: HistoryFilters) {
  const params = new URLSearchParams();
  const values = {
    q: query,
    area,
    action,
    source,
    item: itemId,
    day,
    limit: limit > HISTORY_PAGE_SIZE ? String(limit) : null,
  };

  for (const [key, value] of Object.entries(values)) {
    if (value) {
      params.set(key, value);
    }
  }

  return params.size ? `?${params}` : "";
}
