import type { Metadata } from "next";
import Link from "next/link";

import { HistoryCalendar } from "@/components/history/history-calendar";
import { HistoryFilters } from "@/components/history/history-filters";
import { HistoryGraph } from "@/components/history/history-graph";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClassName } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { APP_ROUTES } from "@/constants/app/app.constants";
import {
  HISTORY_MAX_RESULTS,
  HISTORY_PAGE_SIZE,
} from "@/constants/history/history.constants";
import { todayKey } from "@/lib/date/date";
import {
  parseHistoryFilters,
  toHistoryQuery,
} from "@/lib/history/history-filters";
import { requireUser } from "@/services/auth/session.service";
import {
  getHistoryActivity,
  listHistory,
} from "@/services/history/history.service";
import type { HistoryPageProps } from "@/types/history/history.types";

export const metadata: Metadata = {
  title: "History",
};

export default async function HistoryPage({ searchParams }: HistoryPageProps) {
  const [params, user] = await Promise.all([searchParams, requireUser()]);
  const filters = parseHistoryFilters(params);
  const [activity, { events, hasMore }] = await Promise.all([
    getHistoryActivity(user.id, filters),
    listHistory(user.id, filters),
  ]);

  return (
    <>
      <PageHeader title="History" backHref={APP_ROUTES.home} />
      <HistoryCalendar activity={activity} filters={filters} />
      <HistoryFilters filters={filters} />
      {events.length ? (
        <HistoryGraph events={events} today={todayKey()} />
      ) : (
        <Card>
          <EmptyState
            title="Nothing here"
            description="Everything you or a connected app adds, edits or deletes shows up here, along with sign-ins."
          />
        </Card>
      )}
      {hasMore && filters.limit < HISTORY_MAX_RESULTS ? (
        <Link
          href={`${APP_ROUTES.history}${toHistoryQuery({
            ...filters,
            limit: filters.limit + HISTORY_PAGE_SIZE,
          })}`}
          scroll={false}
          className={buttonClassName("secondary")}
        >
          Show more
        </Link>
      ) : null}
    </>
  );
}
