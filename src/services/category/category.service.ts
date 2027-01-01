import "server-only";

import { DEFAULT_CATEGORIES } from "@/constants/category/category.constants";
import { prisma } from "@/lib/database/prisma";
import { isDuplicateError } from "@/lib/database/prisma-errors";
import { parseIcon, parseTone } from "@/lib/icon/icon-input";
import type { ActionResult } from "@/types/action/action.types";
import type {
  CategoryInput,
  CategoryView,
  TagView,
} from "@/types/category/category.types";

export async function seedUser(userId: string) {
  await prisma.$transaction([
    prisma.category.createMany({
      data: DEFAULT_CATEGORIES.map((category) => ({ ...category, userId })),
    }),
    prisma.moneyAccount.create({
      data: { userId, name: "Cash", type: "CASH", tone: "green" },
    }),
  ]);
}

export async function getCategories(userId: string): Promise<CategoryView[]> {
  const categories = await prisma.category.findMany({
    where: { userId },
    orderBy: { id: "asc" },
  });

  return categories.map(({ id, type, name, icon, tone }) => ({
    id,
    name,
    type: type === "INCOME" ? "INCOME" : "EXPENSE",
    icon: parseIcon(icon) ?? "other",
    tone: parseTone(tone),
  }));
}

export async function getTags(userId: string): Promise<TagView[]> {
  return prisma.tag.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export async function saveCategory(
  userId: string,
  id: string | null,
  input: CategoryInput,
): Promise<ActionResult> {
  try {
    if (!id) {
      await prisma.category.create({ data: { ...input, userId } });
      return { ok: true };
    }

    const { type, ...data } = input;
    const { count } = await prisma.category.updateMany({
      where: { id, userId, type },
      data,
    });
    return count
      ? { ok: true }
      : { ok: false, error: "That category no longer exists." };
  } catch (error) {
    if (isDuplicateError(error)) {
      return { ok: false, error: "You already have a category with that name." };
    }

    throw error;
  }
}

export async function removeCategory(userId: string, id: string) {
  await prisma.category.deleteMany({ where: { id, userId } });
}

export async function removeTag(userId: string, id: string) {
  await prisma.tag.deleteMany({ where: { id, userId } });
}
