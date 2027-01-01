import "server-only";

import { after } from "next/server";

import {
  NOTIFICATION_CHOICES,
  NOTIFICATION_COUNT,
} from "@/constants/notification/notification.constants";
import { prisma } from "@/lib/database/prisma";
import { sendPush } from "@/services/notification/push.service";
import type {
  NotificationChoices,
  NotificationInput,
  NotificationView,
} from "@/types/notification/notification.types";

export function defer(run: () => Promise<unknown>) {
  const task = () =>
    run().catch((error) => console.error("Background task failed", error));

  try {
    after(task);
  } catch {
    void task();
  }
}

export async function getNotificationChoices(
  userId: string,
): Promise<NotificationChoices> {
  const settings = await prisma.notificationSettings.findUnique({
    where: { userId },
  });
  return {
    budgets: settings?.budgets ?? true,
    bills: settings?.bills ?? true,
    cards: settings?.cards ?? true,
  };
}

export async function saveNotificationChoices(
  userId: string,
  choices: NotificationChoices,
) {
  await prisma.notificationSettings.upsert({
    where: { userId },
    create: { ...choices, userId },
    update: choices,
  });
}

export async function notify(userId: string, input: NotificationInput) {
  const choices = await getNotificationChoices(userId);

  if (!choices[NOTIFICATION_CHOICES[input.kind].choice]) {
    return;
  }

  const { count } = await prisma.notification.createMany({
    data: { ...input, userId },
    skipDuplicates: true,
  });

  if (count) {
    await sendPush(userId, input).catch((error) =>
      console.error("Push failed", error),
    );
  }
}

export async function listNotifications(
  userId: string,
): Promise<NotificationView[]> {
  const rows = await prisma.notification.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: NOTIFICATION_COUNT,
  });

  return rows.map(({ id, kind, title, body, href, readAt, createdAt }) => ({
    id,
    kind,
    title,
    body,
    href,
    isUnread: readAt === null,
    createdAt: createdAt.toISOString(),
  }));
}

export function countUnread(userId: string) {
  return prisma.notification.count({ where: { userId, readAt: null } });
}

export async function markNotificationsRead(userId: string) {
  await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}
