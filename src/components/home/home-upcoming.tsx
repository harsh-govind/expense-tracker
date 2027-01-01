import Link from "next/link";

import { UpcomingList } from "@/components/recurring/upcoming-list";
import { Card } from "@/components/ui/card";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { UPCOMING_HOME_COUNT } from "@/constants/recurring/recurring.constants";
import type { UpcomingListProps } from "@/types/recurring/recurring.types";

export function HomeUpcoming({ items, today }: UpcomingListProps) {
  return (
    <Card
      title="Coming up"
      action={
        <Link
          href={APP_ROUTES.recurring}
          className="text-sm font-medium text-secondary underline underline-offset-4"
        >
          {items.length ? "See all" : "Add recurring"}
        </Link>
      }
    >
      {items.length ? (
        <UpcomingList
          items={items.slice(0, UPCOMING_HOME_COUNT)}
          today={today}
        />
      ) : (
        <p className="text-sm text-secondary">
          Rent, subscriptions and salary can add themselves.
        </p>
      )}
    </Card>
  );
}
