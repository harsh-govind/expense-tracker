import "server-only";

import { DEFAULT_CATEGORIES } from "@/constants/category/category.constants";
import { prisma } from "@/lib/database/prisma";
import { isDuplicateError } from "@/lib/database/prisma-errors";
import { parseIcon, parseTone } from "@/lib/icon/icon-input";
import { recordEvent, track } from "@/services/history/history-recorder";
import type { ActionResult, SaveResult } from "@/types/action/action.types";
import type {
  CategoryInput,
  CategoryView,
  TagView,
} from "@/types/category/category.types";

const MISSING_CATEGORY = "That category no longer exists.";

export async function seedUser(userId: string) {
  await prisma.$transaction([
    prisma.category.createMany({
      data: DEFAULT_CATEGORIES.map((category, position) => ({
        ...category,
        position,
        userId,
      })),
    }),
    prisma.moneyAccount.create({
      data: { userId, name: "Cash", type: "CASH", tone: "green" },
    }),
  ]);
}

export async function getCategories(userId: string): Promise<CategoryView[]> {
  const categories = await prisma.category.findMany({
    where: { userId },
    orderBy: [{ position: "asc" }, { id: "asc" }],
  });

  return categories.map(({ id, type, name, icon, tone }) => ({
    id,
    name,
    type: type === "INCOME" ? "INCOME" : "EXPENSE",
    icon: parseIcon(icon) ?? "other",
    tone: parseTone(tone),
  }));
}

export async function getCategoryEntryCounts(userId: string) {
  const groups = await prisma.entry.groupBy({
    by: ["categoryId"],
    where: { userId, categoryId: { not: null } },
    _count: true,
  });

  return Object.fromEntries(
    groups.map(({ categoryId, _count }) => [categoryId, _count]),
  );
}

export async function getTags(userId: string): Promise<TagView[]> {
  return prisma.tag.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

async function writeCategory(
  userId: string,
  id: string | null,
  input: CategoryInput,
): Promise<SaveResult> {
  try {
    if (!id) {
      const last = await prisma.category.findFirst({
        where: { userId, type: input.type },
        orderBy: { position: "desc" },
        select: { position: true },
      });
      const category = await prisma.category.create({
        data: { ...input, userId, position: (last?.position ?? -1) + 1 },
        select: { id: true },
      });
      return { ok: true, id: category.id };
    }

    const { type, ...data } = input;
    const { count } = await prisma.category.updateMany({
      where: { id, userId, type },
      data,
    });
    return count ? { ok: true, id } : { ok: false, error: MISSING_CATEGORY };
  } catch (error) {
    if (isDuplicateError(error)) {
      return {
        ok: false,
        error: "You already have a category with that name.",
      };
    }

    throw error;
  }
}

export async function reorderCategories(userId: string, ids: string[]) {
  const before = await getCategories(userId);
  await prisma.$transaction(
    ids.map((id, position) =>
      prisma.category.updateMany({ where: { id, userId }, data: { position } }),
    ),
  );
  const moved = before.filter(({ id }) => ids.includes(id));
  const after = ids.flatMap(
    (id) => moved.find((category) => category.id === id) ?? [],
  );

  if (after.some(({ id }, index) => id !== moved[index].id)) {
    await recordEvent(userId, {
      action: "UPDATE",
      area: "CATEGORY",
      itemId: null,
      title: "order",
      changes: [
        {
          field: "Order",
          before: moved.map(({ name }) => name),
          after: after.map(({ name }) => name),
        },
      ],
    });
  }
}

async function findBudgetNeeding(
  userId: string,
  kind: "categories" | "tags",
  id: string,
) {
  const budgets = await prisma.budget.findMany({
    where: { userId, [kind]: { some: { id } } },
    select: {
      name: true,
      _count: { select: { categories: true, tags: true } },
    },
  });

  return budgets.find(({ _count }) => _count[kind] === 1)?.name ?? null;
}

async function deleteCategory(
  userId: string,
  id: string,
): Promise<ActionResult> {
  const budget = await findBudgetNeeding(userId, "categories", id);

  if (budget) {
    return {
      ok: false,
      error: `It's the only category in your ${budget} budget. Change that budget first.`,
    };
  }

  const { count } = await prisma.category.deleteMany({
    where: { id, userId },
  });
  return count ? { ok: true } : { ok: false, error: MISSING_CATEGORY };
}

async function deleteTag(userId: string, id: string): Promise<ActionResult> {
  const budget = await findBudgetNeeding(userId, "tags", id);

  if (budget) {
    return {
      ok: false,
      error: `It's the only tag in your ${budget} budget. Change that budget first.`,
    };
  }

  const { count } = await prisma.tag.deleteMany({ where: { id, userId } });
  return count
    ? { ok: true }
    : { ok: false, error: "That tag no longer exists." };
}

export function saveCategory(
  userId: string,
  id: string | null,
  input: CategoryInput,
): Promise<SaveResult> {
  return track(userId, "CATEGORY", id, () => writeCategory(userId, id, input));
}

export function removeCategory(
  userId: string,
  id: string,
): Promise<ActionResult> {
  return track(userId, "CATEGORY", id, () => deleteCategory(userId, id));
}

export function removeTag(userId: string, id: string): Promise<ActionResult> {
  return track(userId, "TAG", id, () => deleteTag(userId, id));
}
