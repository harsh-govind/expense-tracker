"use server";

import { revalidatePath } from "next/cache";

import { parseAccountInput } from "@/lib/account/account-input";
import {
  createAccount,
  removeAccount,
  restoreAccount,
  updateAccount,
} from "@/services/account/account.service";
import { requireUser } from "@/services/auth/session.service";
import type { ActionResult } from "@/types/action/action.types";

export async function saveAccountAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = parseAccountInput(input);

  if (!parsed.ok) {
    return parsed;
  }

  const result = id
    ? await updateAccount(user.id, String(id), parsed.value)
    : await createAccount(user.id, parsed.value);
  revalidatePath("/", "layout");
  return result;
}

export async function removeAccountAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const result = await removeAccount(user.id, String(id));
  revalidatePath("/", "layout");
  return result;
}

export async function restoreAccountAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const result = await restoreAccount(user.id, String(id));
  revalidatePath("/", "layout");
  return result;
}
