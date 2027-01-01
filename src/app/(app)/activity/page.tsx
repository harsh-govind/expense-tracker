import type { Metadata } from "next";
import Link from "next/link";

import { EntryFilters } from "@/components/entry/entry-filters";
import { EntryList } from "@/components/entry/entry-list";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClassName } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { APP_ROUTES } from "@/constants/app/app.constants";
import {
  ENTRY_FILTER_MONTHS,
  ENTRY_MAX_RESULTS,
  ENTRY_PAGE_SIZE,
} from "@/constants/entry/entry.constants";
import { addMonths, todayKey } from "@/lib/date/date";
import { parseEntryFilters } from "@/lib/entry/entry-input";
import { getAccounts } from "@/services/account/account.service";
import { requireUser } from "@/services/auth/session.service";
import { getCategories, getTags } from "@/services/category/category.service";
import { listEntries } from "@/services/entry/entry.service";
import type { ActivityPageProps } from "@/types/entry/entry.types";

export const metadata: Metadata = {
  title: "Activity",
};

export default async function ActivityPage({
  searchParams,
}: ActivityPageProps) {
  const [params, user] = await Promise.all([searchParams, requireUser()]);
  const filters = parseEntryFilters(params);
  const [{ entries, hasMore }, accounts, categories, tags] = await Promise.all([
    listEntries(user.id, filters),
    getAccounts(user.id),
    getCategories(user.id),
    getTags(user.id),
  ]);
  const today = todayKey();
  const months = Array.from({ length: ENTRY_FILTER_MONTHS }, (_, index) =>
    addMonths(today.slice(0, 7), -index),
  );

  if (filters.month && !months.includes(filters.month)) {
    months.push(filters.month);
  }

  const more = new URLSearchParams(
    Object.entries(params).filter(
      (pair): pair is [string, string] => typeof pair[1] === "string",
    ),
  );
  more.set("limit", String(filters.limit + ENTRY_PAGE_SIZE));

  return (
    <>
      <PageHeader title="Activity" />
      <EntryFilters
        filters={filters}
        months={months}
        accounts={accounts}
        categories={categories}
        tags={tags}
      />
      <Card>
        {entries.length ? (
          <EntryList entries={entries} today={today} />
        ) : (
          <EmptyState
            title="Nothing here"
            description="Entries that match show up here. Try another filter or add one."
          />
        )}
      </Card>
      {hasMore && filters.limit < ENTRY_MAX_RESULTS ? (
        <Link
          href={`${APP_ROUTES.activity}?${more}`}
          scroll={false}
          className={buttonClassName("secondary")}
        >
          Show more
        </Link>
      ) : null}
    </>
  );
}
