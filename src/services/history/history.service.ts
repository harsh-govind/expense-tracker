import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { APP_TIMEZONE } from "@/constants/app/app.constants";
import { HISTORY_WEEKS } from "@/constants/history/history.constants";
import { prisma } from "@/lib/database/prisma";
import {
  addDays,
  fromDateKey,
  startOfLocalDay,
  todayKey,
  toLocalDateKey,
} from "@/lib/date/date";
import type {
  HistoryActionName,
  HistoryActivity,
  HistoryArea,
  HistoryChange,
  HistoryEventView,
  HistoryFilters,
} from "@/types/history/history.types";

function getWhere(
  userId: string,
  { query, area, action, source, itemId }: HistoryFilters,
): Prisma.HistoryEventWhereInput {
  return {
    userId,
    area: area ?? undefined,
    action: action ?? undefined,
    itemId: itemId ?? undefined,
    clientId: source
      ? source === "connected"
        ? { not: null }
        : null
      : undefined,
    title: query ? { contains: query, mode: "insensitive" } : undefined,
  };
}

export async function listHistory(userId: string, filters: HistoryFilters) {
  const { day, limit } = filters;
  const rows = await prisma.historyEvent.findMany({
    where: {
      ...getWhere(userId, filters),
      createdAt: day
        ? { gte: startOfLocalDay(day), lt: startOfLocalDay(addDays(day, 1)) }
        : undefined,
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
  });

  return {
    events: rows.slice(0, limit).map(
      (row): HistoryEventView => ({
        id: row.id,
        action: row.action,
        area: row.area as HistoryArea,
        itemId: row.itemId,
        title: row.title,
        changes: row.changes as unknown as HistoryChange[],
        canRestore: row.snapshot !== null,
        source: row.source,
        isConnected: row.clientId !== null,
        device: row.device,
        ipAddress: row.ipAddress,
        createdAt: row.createdAt.toISOString(),
        day: toLocalDateKey(row.createdAt),
      }),
    ),
    hasMore: rows.length > limit,
  };
}

export async function getHistoryActivity(
  userId: string,
  { query, area, action, source, itemId }: HistoryFilters,
): Promise<HistoryActivity> {
  const end = todayKey();
  const weekday = (fromDateKey(end).getUTCDay() + 6) % 7;
  const start = addDays(end, -weekday - (HISTORY_WEEKS - 1) * 7);
  const conditions = [
    Prisma.sql`"userId" = ${userId}`,
    Prisma.sql`"createdAt" >= ${startOfLocalDay(start).toISOString()}::timestamptz AT TIME ZONE 'UTC'`,
    area ? Prisma.sql`"area" = ${area}` : null,
    action ? Prisma.sql`"action" = ${action}::"HistoryAction"` : null,
    itemId ? Prisma.sql`"itemId" = ${itemId}` : null,
    source === "connected" ? Prisma.sql`"clientId" IS NOT NULL` : null,
    source === "app" ? Prisma.sql`"clientId" IS NULL` : null,
    query ? Prisma.sql`POSITION(LOWER(${query}) IN LOWER("title")) > 0` : null,
  ].filter((condition) => condition !== null);
  const rows = await prisma.$queryRaw<
    { day: string; action: HistoryActionName; count: number }[]
  >`
    SELECT
      TO_CHAR("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${APP_TIMEZONE}, 'YYYY-MM-DD') AS "day",
      "action"::text AS "action",
      COUNT(*)::int AS "count"
    FROM "history_event"
    WHERE ${Prisma.join(conditions, " AND ")}
    GROUP BY 1, 2
  `;
  const days = new Map<string, number>();
  const totals = { CREATE: 0, UPDATE: 0, DELETE: 0, RESTORE: 0, ACCESS: 0 };

  for (const row of rows) {
    days.set(row.day, (days.get(row.day) ?? 0) + row.count);
    totals[row.action] += row.count;
  }

  return {
    start,
    end,
    totals,
    days: Array.from(days, ([day, count]) => ({ day, count })).sort((a, b) =>
      a.day.localeCompare(b.day),
    ),
  };
}
