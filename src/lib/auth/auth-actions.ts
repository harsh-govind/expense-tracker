"use server";

import { APIError } from "better-auth/api";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { APP_ROUTES } from "@/constants/app/app.constants";
import { auth } from "@/lib/auth/auth";
import { removeUser } from "@/services/auth/account-removal";
import { getSignInMethods, requireUser } from "@/services/auth/session.service";
import type { ActionResult } from "@/types/action/action.types";

export async function setPasswordAction(
  newPassword: string,
): Promise<ActionResult> {
  await requireUser();

  try {
    await auth.api.setPassword({
      body: { newPassword: String(newPassword) },
      headers: await headers(),
    });
  } catch (error) {
    if (error instanceof APIError) {
      return { ok: false, error: error.message };
    }

    throw error;
  }

  revalidatePath(APP_ROUTES.settings);
  return { ok: true };
}

export async function deleteAccountAction(
  answer: string,
): Promise<ActionResult> {
  const user = await requireUser();
  const { password } = await getSignInMethods(user.id);

  if (password) {
    try {
      await auth.api.verifyPassword({
        body: { password: String(answer) },
        headers: await headers(),
      });
    } catch (error) {
      if (error instanceof APIError) {
        return { ok: false, error: "That password isn't right." };
      }

      throw error;
    }
  } else if (String(answer).trim().toLowerCase() !== user.email.toLowerCase()) {
    return { ok: false, error: "That doesn't match your email." };
  }

  await removeUser(user.id);
  return { ok: true };
}
