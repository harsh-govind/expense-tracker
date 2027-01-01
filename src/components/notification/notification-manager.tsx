"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Icon } from "@/components/icon/icon";
import { PageHeader } from "@/components/layout/page-header";
import { PushSettings } from "@/components/notification/push-settings";
import { Card, EmptyState } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { NOTIFICATION_CHOICES } from "@/constants/notification/notification.constants";
import { useAction } from "@/hooks/ui/use-action";
import { formatMoment } from "@/lib/date/date";
import {
  markNotificationsReadAction,
  saveNotificationChoicesAction,
} from "@/lib/notification/notification-actions";
import type {
  NotificationKindName,
  NotificationManagerProps,
} from "@/types/notification/notification.types";

const ICONS = { BUDGET: "budget", BILL: "repeat", CARD: "card" } as const;

export function NotificationManager({
  notifications,
  choices: savedChoices,
  appId,
  userId,
}: NotificationManagerProps) {
  const { run } = useAction();
  const [choices, setChoices] = useState(savedChoices);
  const [shown] = useState(notifications);
  const hasUnread = notifications.some(({ isUnread }) => isUnread);

  useEffect(() => {
    if (hasUnread) {
      void markNotificationsReadAction();
    }
  }, [hasUnread]);

  return (
    <>
      <PageHeader title="Notifications" backHref={APP_ROUTES.home} />
      <Card>
        {shown.length ? (
          <ul className="-my-1 divide-y">
            {shown.map(
              ({ id, kind, title, body, href, isUnread, createdAt }) => (
                <li key={id}>
                  <Link href={href} className="flex items-start gap-3 py-3">
                    <Icon name={ICONS[kind]} className="mt-0.5 size-5" />
                    <span className="grid min-w-0 flex-1">
                      <span className="text-[15px] font-medium wrap-anywhere">
                        {title}
                      </span>
                      <span className="text-sm text-secondary wrap-anywhere">
                        {body}
                      </span>
                      <span className="text-[13px] text-subtle">
                        {formatMoment(createdAt)}
                      </span>
                    </span>
                    {isUnread ? (
                      <span className="mt-2 size-2 shrink-0 rounded-full bg-series-1">
                        <span className="sr-only">New</span>
                      </span>
                    ) : null}
                  </Link>
                </li>
              ),
            )}
          </ul>
        ) : (
          <EmptyState
            title="Nothing new"
            description="Budget warnings, upcoming bills and card due dates show up here."
          />
        )}
      </Card>
      <Card title="Settings">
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
