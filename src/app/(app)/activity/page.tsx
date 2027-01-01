import type { Metadata } from "next";
import Link from "next/link";

import { EntryFilters } from "@/components/entry/entry-filters";
import { EntryList } from "@/components/entry/entry-list";
import { PageHeader } from "@/components/layout/page-header";
import { MoneyText } from "@/components/money/money";
import { buttonClassName } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { APP_ROUTES } from "@/constants/app/app.constants";
import {
  ENTRY_MAX_RESULTS,
  ENTRY_PAGE_SIZE,
} from "@/constants/entry/entry.constants";
import { todayKey } from "@/lib/date/date";
import { formatEntryCount } from "@/lib/entry/entry-count";
import { parseEntryFilters, toFilterParams } from "@/lib/entry/entry-filters";
import { formatMoney } from "@/lib/money/money";
import { getAccounts } from "@/services/account/account.service";
import { requireUser } from "@/services/auth/session.service";
import { getCategories, getTags } from "@/services/category/category.service";
import { listEntries, summarizeEntries } from "@/services/entry/entry.service";
import { getPeople } from "@/services/person/person.service";
import type { ActivityPageProps } from "@/types/entry/entry.types";

export const metadata: Metadata = {
  title: "Activity",
};

export default async function ActivityPage({
  searchParams,
}: ActivityPageProps) {
  const [params, user] = await Promise.all([searchParams, requireUser()]);
  const filters = parseEntryFilters(params);
  const isFiltered = toFilterParams({ ...filters, limit: ENTRY_PAGE_SIZE });
  const [{ entries, hasMore }, summary, accounts, categories, tags, people] =
    await Promise.all([
      listEntries(user.id, filters),
      isFiltered ? summarizeEntries(user.id, filters) : null,
      getAccounts(user.id),
      getCategories(user.id),
      getTags(user.id),
      getPeople(user.id),
    ]);
  const today = todayKey();
  const more = toFilterParams({
    ...filters,
    limit: filters.limit + ENTRY_PAGE_SIZE,
  });

  return (
    <>
      <PageHeader title="Activity" />
      <EntryFilters
        filters={filters}
        options={{ accounts, categories, tags, people }}
        today={today}
      />
      {summary?.count ? (
        <p role="status" className="px-1 text-sm text-secondary">
          <MoneyText
            text={[
              formatEntryCount(summary.count),
              summary.spent ? `${formatMoney(summary.spent)} spent` : "",
              summary.income ? `${formatMoney(summary.income)} income` : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          />
        </p>
      ) : null}
      <Card>
        {entries.length ? (
          <EntryList
            entries={entries}
            today={today}
            isFlat={filters.sort === "largest" || filters.sort === "smallest"}
          />
        ) : (
          <EmptyState
            title={isFiltered ? "No matches" : "Nothing here"}
            description={
              isFiltered
                ? "Try fewer words or remove a filter."
                : "Entries you add show up here."
            }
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
