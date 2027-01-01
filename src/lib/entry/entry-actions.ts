"use server";

import { revalidatePath } from "next/cache";

import { parseEntryInput } from "@/lib/entry/entry-input";
import { parseId } from "@/lib/input/input";
import { requireUser } from "@/services/auth/session.service";
import { getBudgetAlerts } from "@/services/budget/budget.service";
import {
  removeEntry,
  saveEntry,
  saveEntryOnce,
} from "@/services/entry/entry.service";
import type { ActionResult } from "@/types/action/action.types";
import type { SaveEntryResult } from "@/types/entry/entry.types";

export async function saveEntryAction(
  id: string | null,
  input: unknown,
  clientKey?: string,
): Promise<SaveEntryResult> {
  const user = await requireUser();
  const parsed = parseEntryInput(input);

  if (!parsed.ok) {
    return parsed;
  }

  const key = parseId(clientKey);
  const result =
    !id && key
      ? await saveEntryOnce(user.id, key, parsed.value)
      : await saveEntry(user.id, id ? String(id) : null, parsed.value);
  revalidatePath("/", "layout");

  if (!result.ok) {
    return result;
  }

  return {
    ok: true,
    alerts:
      parsed.value.type === "EXPENSE"
        ? await getBudgetAlerts(user.id, parsed.value).catch((error) => {
            console.error("Budget check failed", error);
            return [];
          })
        : [],
  };
}

export async function removeEntryAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const result = await removeEntry(user.id, String(id));
  revalidatePath("/", "layout");
  return result;
}
