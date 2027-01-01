import Link from "next/link";

import { EntryList } from "@/components/entry/entry-list";
import { HomeAccounts } from "@/components/home/home-accounts";
import { HomeBudgets } from "@/components/home/home-budgets";
import { HomeUpcoming } from "@/components/home/home-upcoming";
import { Icon } from "@/components/icon/icon";
import { AmountsToggle } from "@/components/money/amounts-toggle";
import { Money } from "@/components/money/money";
import { buttonClassName } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { getNetBalance } from "@/lib/account/account-balance";
import { addMonths, formatDate, todayKey } from "@/lib/date/date";
import { parseEntryFilters } from "@/lib/entry/entry-filters";
import { getAccounts } from "@/services/account/account.service";
import { getSpent } from "@/services/analytics/analytics.service";
import { requireUser } from "@/services/auth/session.service";
import { getBudgets } from "@/services/budget/budget.service";
import { listEntries } from "@/services/entry/entry.service";
import { countUnread } from "@/services/notification/notification.service";
import { getPeople } from "@/services/person/person.service";
import { getUpcoming } from "@/services/recurring/recurring.service";

const RECENT_COUNT = 8;

export default async function HomePage() {
  const user = await requireUser();
  const today = todayKey();
  const month = today.slice(0, 7);
  const [accounts, people, spent, { entries }, budgets, upcoming, unread] =
    await Promise.all([
      getAccounts(user.id),
      getPeople(user.id),
      getSpent(user.id, `${month}-01`, `${addMonths(month, 1)}-01`),
      listEntries(user.id, { ...parseEntryFilters({}), limit: RECENT_COUNT }),
      getBudgets(user.id),
      getUpcoming(user.id),
      countUnread(user.id),
    ]);
  const shared = people.reduce((total, { balance }) => total + balance, 0);

  return (
    <>
      <header className="flex min-h-11 items-center justify-between">
        <h1 className="truncate text-[22px] font-semibold tracking-tight">
          Hi, {user.name.split(" ")[0]}
        </h1>
        <span className="-mr-2 flex">
          <AmountsToggle />
          <Link
            href={APP_ROUTES.notifications}
            aria-label={
              unread ? `Notifications, ${unread} new` : "Notifications"
            }
            className="relative flex size-11 items-center justify-center rounded-full text-secondary hover:bg-muted"
          >
            <Icon name="bell" />
            {unread ? (
              <span className="absolute top-1.5 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-negative px-1 text-[10px] font-semibold text-surface">
                {Math.min(unread, 99)}
              </span>
            ) : null}
          </Link>
          <Link
            href={APP_ROUTES.settings}
            aria-label="Settings"
            className="flex size-11 items-center justify-center rounded-full text-secondary hover:bg-muted md:hidden"
          >
            <Icon name="settings" />
          </Link>
        </span>
      </header>

      <Card>
        <Link href={APP_ROUTES.analytics} className="block">
          <p className="text-sm text-secondary">
            Spent in {formatDate(today, { month: "long" })}
          </p>
          <p className="text-4xl font-semibold tracking-tight">
            <Money amount={spent} />
          </p>
        </Link>
        <div className="mt-4 grid grid-cols-2 gap-3 border-t pt-4">
          <Link href={APP_ROUTES.accounts}>
            <span className="block text-sm text-secondary">Balance</span>
            <span className="text-lg font-semibold">
              <Money amount={getNetBalance(accounts)} />
            </span>
          </Link>
          <Link href={APP_ROUTES.people}>
            <span className="block text-sm text-secondary">
              {shared < 0 ? "You owe people" : "People owe you"}
            </span>
            <span className="text-lg font-semibold">
              <Money amount={Math.abs(shared)} />
            </span>
          </Link>
        </div>
      </Card>

      <HomeBudgets budgets={budgets} />
      <HomeUpcoming items={upcoming} today={today} />

      <Card
        title="Recent"
        action={
          entries.length ? (
            <Link
              href={APP_ROUTES.activity}
              className="text-sm font-medium text-secondary underline underline-offset-4"
            >
              See all
            </Link>
          ) : null
        }
      >
        {entries.length ? (
          <EntryList entries={entries} today={today} />
        ) : (
          <EmptyState
            title="Add your first expense"
            description="Type an amount, pick a category and save."
            action={
              <Link href={APP_ROUTES.add} className={buttonClassName()}>
                <Icon name="plus" />
                Add expense
              </Link>
            }
          />
        )}
      </Card>

      <HomeAccounts accounts={accounts} />
    </>
  );
}
