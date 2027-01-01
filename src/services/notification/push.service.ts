import "server-only";

import { randomUUID } from "node:crypto";

import { ONESIGNAL_API_URL } from "@/constants/notification/notification.constants";
import type { NotificationInput } from "@/types/notification/notification.types";

const TIMEOUT_MS = 10_000;

const appId = process.env.ONESIGNAL_APP_ID;
const apiKey = process.env.ONESIGNAL_API_KEY;

export const pushAppId = appId && apiKey ? appId : null;

export async function sendPush(
  userId: string,
  { title, body, href }: NotificationInput,
) {
  if (!pushAppId) {
    return;
  }

  const response = await fetch(`${ONESIGNAL_API_URL}/notifications`, {
    method: "POST",
    headers: {
      Authorization: `Key ${apiKey}`,
      "Content-Type": "application/json; charset=utf-8",
    },
    body: JSON.stringify({
      app_id: pushAppId,
      target_channel: "push",
      include_aliases: { external_id: [userId] },
      headings: { en: title },
      contents: { en: body },
      url: new URL(href, process.env.BETTER_AUTH_URL).href,
      idempotency_key: randomUUID(),
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`OneSignal replied ${response.status}`);
  }
}

export async function forgetPushUser(userId: string) {
  if (!pushAppId) {
    return;
  }

  const response = await fetch(
    `${ONESIGNAL_API_URL}/apps/${pushAppId}/users/by/external_id/${userId}`,
    {
      method: "DELETE",
      headers: { Authorization: `Key ${apiKey}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );

  if (!response.ok && response.status !== 404) {
    throw new Error(`OneSignal replied ${response.status}`);
  }
}
