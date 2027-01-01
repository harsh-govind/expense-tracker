"use server";

import { revalidatePath } from "next/cache";

import { parseBudgetInput } from "@/lib/budget/budget-input";
import { requireUser } from "@/services/auth/session.service";
import {
  pauseBudget,
  removeBudget,
  saveBudget,
} from "@/services/budget/budget.service";
import type { ActionResult } from "@/types/action/action.types";

export async function saveBudgetAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = parseBudgetInput(input);

  if (!parsed.ok) {
    return parsed;
  }

  const result = await saveBudget(
    user.id,
    id ? String(id) : null,
    parsed.value,
  );
  revalidatePath("/", "layout");
  return result;
}

export async function pauseBudgetAction(
  id: string,
  isPaused: boolean,
): Promise<ActionResult> {
  const user = await requireUser();
  const result = await pauseBudget(user.id, String(id), isPaused === true);
  revalidatePath("/", "layout");
  return result;
}

export async function removeBudgetAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const result = await removeBudget(user.id, String(id));
  revalidatePath("/", "layout");
  return result;
}
