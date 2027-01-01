"use server";

import { revalidatePath } from "next/cache";

import { APP_ROUTES } from "@/constants/app/app.constants";
import { toFields } from "@/lib/input/input";
import { requireUser } from "@/services/auth/session.service";
import {
  markNotificationsRead,
  saveNotificationChoices,
} from "@/services/notification/notification.service";
import type { ActionResult } from "@/types/action/action.types";

export async function markNotificationsReadAction(): Promise<ActionResult> {
  const user = await requireUser();
  await markNotificationsRead(user.id);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveNotificationChoicesAction(
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  const fields = toFields(input);
  await saveNotificationChoices(user.id, {
    budgets: fields.budgets === true,
    bills: fields.bills === true,
    cards: fields.cards === true,
  });
  revalidatePath(APP_ROUTES.notificationSettings);
  return { ok: true };
}
