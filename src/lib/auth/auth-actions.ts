"use server";

import { APIError } from "better-auth/api";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { APP_ROUTES } from "@/constants/app/app.constants";
import { auth } from "@/lib/auth/auth";
import { requireUser } from "@/services/auth/session.service";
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
