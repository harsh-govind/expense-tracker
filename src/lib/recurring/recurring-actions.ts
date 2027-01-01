"use server";

import { revalidatePath } from "next/cache";

import { parseRecurringInput } from "@/lib/recurring/recurring-input";
import { requireUser } from "@/services/auth/session.service";
import {
  addNextEntry,
  pauseRecurring,
  removeRecurring,
  saveRecurring,
  skipNextEntry,
} from "@/services/recurring/recurring.service";
import type { ActionResult } from "@/types/action/action.types";

export async function saveRecurringAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = parseRecurringInput(input);

  if (!parsed.ok) {
    return parsed;
  }

  const result = await saveRecurring(
    user.id,
    id ? String(id) : null,
    parsed.value,
  );
  revalidatePath("/", "layout");
  return result;
}

async function change(
  id: string,
  run: (userId: string, id: string) => Promise<ActionResult>,
) {
  const user = await requireUser();
  const result = await run(user.id, String(id));
  revalidatePath("/", "layout");
  return result;
}

export async function addNextEntryAction(id: string) {
  return change(id, addNextEntry);
}

export async function skipNextEntryAction(id: string) {
  return change(id, skipNextEntry);
}

export async function pauseRecurringAction(id: string, isPaused: boolean) {
  return change(id, (userId, itemId) =>
    pauseRecurring(userId, itemId, isPaused === true),
  );
}

export async function removeRecurringAction(id: string) {
  return change(id, removeRecurring);
}
