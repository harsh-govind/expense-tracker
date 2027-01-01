"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/services/auth/session.service";
import { sharePerson, stopSharing } from "@/services/share/share.service";
import type { ActionResult } from "@/types/action/action.types";
import type { ShareResult } from "@/types/share/share.types";

export async function sharePersonAction(
  personId: string,
): Promise<ShareResult> {
  const user = await requireUser();
  const result = await sharePerson(user.id, String(personId));
  revalidatePath("/people", "layout");
  return result;
}

export async function stopSharingAction(
  personId: string,
): Promise<ActionResult> {
  const user = await requireUser();
  const result = await stopSharing(user.id, String(personId));
  revalidatePath("/people", "layout");
  return result;
}
