import type { Prisma } from "@/generated/prisma/client";
import { fromDateKey } from "@/lib/date/date";
import type { BudgetRange, BudgetView } from "@/types/budget/budget.types";

export function getBudgetEntryWhere(
  userId: string,
  budget: Pick<BudgetView, "categoryIds" | "accountIds" | "tags">,
  { start, end }: Pick<BudgetRange, "start" | "end">,
): Prisma.EntryWhereInput {
  const { categoryIds, accountIds, tags } = budget;

  return {
    userId,
    type: "EXPENSE",
    isRecord: false,
    date: { gte: fromDateKey(start), lt: fromDateKey(end) },
    categoryId: categoryIds.length ? { in: categoryIds } : undefined,
    accountId: accountIds.length ? { in: accountIds } : undefined,
    tags: tags.length ? { some: { name: { in: tags } } } : undefined,
  };
}
