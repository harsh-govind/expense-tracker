import type { Metadata } from "next";

import { NotificationPreferences } from "@/components/notification/notification-preferences";
import { requireUser } from "@/services/auth/session.service";
import { getNotificationChoices } from "@/services/notification/notification.service";
import { pushAppId } from "@/services/notification/push.service";

export const metadata: Metadata = {
  title: "Notification settings",
};

export default async function NotificationSettingsPage() {
  const user = await requireUser();

  return (
    <NotificationPreferences
      choices={await getNotificationChoices(user.id)}
      appId={pushAppId}
      userId={user.id}
    />
  );
}
