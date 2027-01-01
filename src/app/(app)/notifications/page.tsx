import type { Metadata } from "next";

import { NotificationManager } from "@/components/notification/notification-manager";
import { requireUser } from "@/services/auth/session.service";
import {
  getNotificationChoices,
  listNotifications,
} from "@/services/notification/notification.service";
import { pushAppId } from "@/services/notification/push.service";

export const metadata: Metadata = {
  title: "Notifications",
};

export default async function NotificationsPage() {
  const user = await requireUser();
  const [notifications, choices] = await Promise.all([
    listNotifications(user.id),
    getNotificationChoices(user.id),
  ]);

  return (
    <NotificationManager
      notifications={notifications}
      choices={choices}
      appId={pushAppId}
      userId={user.id}
    />
  );
}
