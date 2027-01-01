"use client";

import { useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { PushSettings } from "@/components/notification/push-settings";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { NOTIFICATION_CHOICES } from "@/constants/notification/notification.constants";
import { useAction } from "@/hooks/ui/use-action";
import { saveNotificationChoicesAction } from "@/lib/notification/notification-actions";
import type {
  NotificationKindName,
  NotificationPreferencesProps,
} from "@/types/notification/notification.types";

export function NotificationPreferences({
  choices: savedChoices,
  appId,
  userId,
}: NotificationPreferencesProps) {
  const { run } = useAction();
  const [choices, setChoices] = useState(savedChoices);

  return (
    <>
      <PageHeader title="Notifications" backHref={APP_ROUTES.settings} />
      <Card>
        <div className="grid gap-4">
          <PushSettings appId={appId} userId={userId} />
          {(Object.keys(NOTIFICATION_CHOICES) as NotificationKindName[]).map(
            (kind) => {
              const { choice, label, detail } = NOTIFICATION_CHOICES[kind];
              return (
                <label
                  key={kind}
                  className="flex cursor-pointer items-center justify-between gap-3"
                >
                  <span>
                    <span className="block text-[15px] font-medium">
                      {label}
                    </span>
                    <span className="block text-[13px] text-subtle">
                      {detail}
                    </span>
                  </span>
                  <Switch
                    isOn={choices[choice]}
                    onChange={(isOn) => {
                      const next = { ...choices, [choice]: isOn };
                      setChoices(next);
                      run(() => saveNotificationChoicesAction(next));
                    }}
                  />
                </label>
              );
            },
          )}
        </div>
      </Card>
    </>
  );
}
