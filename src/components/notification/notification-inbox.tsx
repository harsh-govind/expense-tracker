"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Icon } from "@/components/icon/icon";
import { PageHeader } from "@/components/layout/page-header";
import { MoneyText } from "@/components/money/money";
import { Card, EmptyState } from "@/components/ui/card";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { formatMoment } from "@/lib/date/date";
import { markNotificationsReadAction } from "@/lib/notification/notification-actions";
import type { NotificationInboxProps } from "@/types/notification/notification.types";

const ICONS = { BUDGET: "budget", BILL: "repeat", CARD: "card" } as const;

export function NotificationInbox({ notifications }: NotificationInboxProps) {
  const [shown] = useState(notifications);
  const hasUnread = notifications.some(({ isUnread }) => isUnread);

  useEffect(() => {
    if (hasUnread) {
      void markNotificationsReadAction();

      if ("clearAppBadge" in navigator) {
        void navigator.clearAppBadge().catch(() => {});
      }
    }
  }, [hasUnread]);

  return (
    <>
      <PageHeader
        title="Notifications"
        backHref={APP_ROUTES.home}
        action={
          <Link
            href={APP_ROUTES.notificationSettings}
            aria-label="Notification settings"
            className="-mr-2 flex size-11 items-center justify-center rounded-full text-secondary hover:bg-muted"
          >
            <Icon name="settings" />
          </Link>
        }
      />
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
                        <MoneyText text={title} />
                      </span>
                      <span className="text-sm text-secondary wrap-anywhere">
                        <MoneyText text={body} />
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
    </>
  );
}
