"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/services/auth/session.service";
import { restoreEvent, undoDelete } from "@/services/history/history-restore";
import type { ActionResult } from "@/types/action/action.types";

export async function restoreEventAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const result = await restoreEvent(user.id, String(id));
  revalidatePath("/", "layout");
  return result;
}

export async function undoDeleteAction(itemId: string): Promise<ActionResult> {
  const user = await requireUser();
  const result = await undoDelete(user.id, String(itemId));
  revalidatePath("/", "layout");
  return result;
}
