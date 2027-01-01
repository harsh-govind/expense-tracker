import type { Metadata } from "next";
import Link from "next/link";

import { BarChart } from "@/components/analytics/bar-chart";
import { Breakdown } from "@/components/analytics/breakdown";
import { FlowChart } from "@/components/analytics/flow-chart";
import { Icon } from "@/components/icon/icon";
import { PageHeader } from "@/components/layout/page-header";
import { Money } from "@/components/money/money";
import { Card, EmptyState } from "@/components/ui/card";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { parseAnalyticsPeriod } from "@/lib/analytics/analytics-period";
import { todayKey } from "@/lib/date/date";
import { joinClassNames } from "@/lib/styles/class-names";
import { getAnalytics } from "@/services/analytics/analytics.service";
import { requireUser } from "@/services/auth/session.service";
import type { AnalyticsPageProps } from "@/types/analytics/analytics.types";

export const metadata: Metadata = {
  title: "Analytics",
};

const ARROW_CLASSES =
  "flex size-11 items-center justify-center rounded-full hover:bg-muted";

export default async function AnalyticsPage({
  searchParams,
}: AnalyticsPageProps) {
  const [params, user] = await Promise.all([searchParams, requireUser()]);
  const today = todayKey();
  const period = parseAnalyticsPeriod(params, today);
  const view = await getAnalytics(user.id, period);
  const change = view.spent - view.previousSpent;
  const isMonth = period.range === "month";
  const ranges = [
    {
      label: "Month",
      href: APP_ROUTES.analytics,
      isActive: isMonth,
    },
    {
      label: "Year",
      href: `${APP_ROUTES.analytics}?year=${period.value.slice(0, 4)}`,
      isActive: !isMonth,
    },
  ];

  return (
    <>
      <PageHeader
        title="Analytics"
        action={
          <nav aria-label="Range" className="flex rounded-xl bg-muted p-1">
            {ranges.map(({ label, href, isActive }) => (
              <Link
                key={label}
                href={href}
                aria-current={isActive ? "true" : undefined}
                className={joinClassNames(
                  "flex min-h-9 items-center rounded-lg px-3 text-sm font-medium",
                  isActive
                    ? "bg-surface shadow-sm dark:bg-border"
                    : "text-secondary",
                )}
              >
                {label}
              </Link>
            ))}
          </nav>
        }
      />
      <div className="flex items-center justify-between">
        <Link
          href={period.previousHref}
          aria-label="Earlier"
          className={ARROW_CLASSES}
        >
          <Icon name="back" />
        </Link>
        <p className="text-[15px] font-medium">{period.label}</p>
        {period.nextHref ? (
          <Link
            href={period.nextHref}
            aria-label="Later"
            className={ARROW_CLASSES}
          >
            <Icon name="next" />
          </Link>
        ) : (
          <span className="size-11" />
        )}
      </div>

      <Card>
        <p className="text-sm text-secondary">You spent</p>
        <p className="text-[32px] font-semibold tracking-tight">
          <Money amount={view.spent} />
        </p>
        {view.previousSpent ? (
          <p className="text-sm text-secondary">
            {change === 0 ? (
              "The same as "
            ) : (
              <>
                <Money amount={Math.abs(change)} />{" "}
                {change > 0 ? "more" : "less"} than{" "}
              </>
            )}
            {period.previousLabel}
          </p>
        ) : null}
        <dl className="mt-4 grid grid-cols-2 gap-3 border-t pt-4">
          <div>
            <dt className="text-sm text-secondary">Income</dt>
            <dd className="text-lg font-semibold">
              <Money amount={view.income} />
            </dd>
          </div>
          <div>
            <dt className="text-sm text-secondary">
              {view.income >= view.spent ? "Left over" : "Overspent"}
            </dt>
            <dd className="text-lg font-semibold">
              <Money amount={Math.abs(view.income - view.spent)} />
            </dd>
          </div>
        </dl>
      </Card>

      {view.spent ? (
        <>
          <Card title={isMonth ? "Spending by day" : "Spending by month"}>
            <BarChart
              key={period.value}
              title={isMonth ? "Spending by day" : "Spending by month"}
              points={view.trend}
            />
          </Card>
          <Card title="Where it went">
            <Breakdown items={view.categories} />
          </Card>
        </>
      ) : (
        <Card>
          <EmptyState
            title="No spending in this period"
            description="Add an expense and the charts fill in."
          />
        </Card>
      )}

      <Card title={isMonth ? "Last 6 months" : "Income and spending"}>
        <FlowChart key={period.value} points={view.flow} />
      </Card>

      {view.accounts.length ? (
        <Card title="Paid from">
          <Breakdown items={view.accounts} />
        </Card>
      ) : null}
      {view.tags.length ? (
        <Card title="Tags">
          <Breakdown items={view.tags} />
        </Card>
      ) : null}
      <p className="px-1 text-[13px] text-subtle">
        Split expenses count only your share.
      </p>
    </>
  );
}
