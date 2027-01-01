import type { Metadata } from "next";

import { NotificationInbox } from "@/components/notification/notification-inbox";
import { requireUser } from "@/services/auth/session.service";
import { listNotifications } from "@/services/notification/notification.service";

export const metadata: Metadata = {
  title: "Notifications",
};

export default async function NotificationsPage() {
  const user = await requireUser();

  return <NotificationInbox notifications={await listNotifications(user.id)} />;
}
