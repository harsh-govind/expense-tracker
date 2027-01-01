"use server";

import { revalidatePath } from "next/cache";

import {
  parseCategoryInput,
  parseCategoryOrder,
} from "@/lib/category/category-input";
import { parseTagName } from "@/lib/entry/entry-input";
import { requireUser } from "@/services/auth/session.service";
import {
  removeCategory,
  removeTag,
  renameTag,
  reorderCategories,
  saveCategory,
} from "@/services/category/category.service";
import type { ActionResult, SaveResult } from "@/types/action/action.types";

export async function saveCategoryAction(
  id: string | null,
  input: unknown,
): Promise<SaveResult> {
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

export async function reorderCategoriesAction(
  ids: string[],
): Promise<ActionResult> {
  const user = await requireUser();
  await reorderCategories(user.id, parseCategoryOrder(ids));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeCategoryAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const result = await removeCategory(user.id, String(id));
  revalidatePath("/", "layout");
  return result;
}

export async function removeTagAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const result = await removeTag(user.id, String(id));
  revalidatePath("/", "layout");
  return result;
}

export async function renameTagAction(
  id: string,
  name: string,
): Promise<ActionResult> {
  const user = await requireUser();
  const result = await renameTag(user.id, String(id), parseTagName(name));
  revalidatePath("/", "layout");
  return result;
}
