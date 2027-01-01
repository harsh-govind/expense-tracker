"use server";

import { revalidatePath } from "next/cache";

import { parseGoalDeposit, parseGoalInput } from "@/lib/goal/goal-input";
import { requireUser } from "@/services/auth/session.service";
import {
  addGoalDeposit,
  removeGoal,
  removeGoalDeposit,
  saveGoal,
} from "@/services/goal/goal.service";
import type { ActionResult } from "@/types/action/action.types";

export async function saveGoalAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = parseGoalInput(input);

  if (!parsed.ok) {
    return parsed;
  }

  const result = await saveGoal(user.id, id ? String(id) : null, parsed.value);
  revalidatePath("/", "layout");
  return result;
}

export async function addGoalDepositAction(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = parseGoalDeposit(input);

  if (!parsed.ok) {
    return parsed;
  }

  const result = await addGoalDeposit(user.id, String(id), parsed.value);
  revalidatePath("/", "layout");
  return result;
}

export async function removeGoalDepositAction(
  id: string,
  depositId: string,
): Promise<ActionResult> {
  const user = await requireUser();
  const result = await removeGoalDeposit(
    user.id,
    String(id),
    String(depositId),
  );
  revalidatePath("/", "layout");
  return result;
}

export async function removeGoalAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const result = await removeGoal(user.id, String(id));
  revalidatePath("/", "layout");
  return result;
}
