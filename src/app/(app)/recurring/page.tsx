import type { Metadata } from "next";

import { RecurringManager } from "@/components/recurring/recurring-manager";
import { todayKey } from "@/lib/date/date";
import { requireUser } from "@/services/auth/session.service";
import {
  getRecurring,
  getUpcoming,
} from "@/services/recurring/recurring.service";

export const metadata: Metadata = {
  title: "Recurring",
};

export default async function RecurringPage() {
  const user = await requireUser();
  const items = await getRecurring(user.id);

  return (
    <RecurringManager
      items={items}
      upcoming={await getUpcoming(user.id, items)}
      today={todayKey()}
    />
  );
}
