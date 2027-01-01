"use server";

import { revalidatePath } from "next/cache";

import { parseCategoryInput } from "@/lib/category/category-input";
import { requireUser } from "@/services/auth/session.service";
import {
  removeCategory,
  removeTag,
  saveCategory,
} from "@/services/category/category.service";
import type { ActionResult } from "@/types/action/action.types";

export async function saveCategoryAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = parseCategoryInput(input);

  if (!parsed.ok) {
    return parsed;
  }

  const result = await saveCategory(
    user.id,
    id ? String(id) : null,
    parsed.value,
  );
  revalidatePath("/", "layout");
  return result;
}

export async function removeCategoryAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  await removeCategory(user.id, String(id));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeTagAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  await removeTag(user.id, String(id));
  revalidatePath("/", "layout");
  return { ok: true };
}
