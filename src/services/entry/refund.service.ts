import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import {
  REFUND_RESULTS,
  SEARCH_LENGTH,
} from "@/constants/entry/entry.constants";
import { prisma } from "@/lib/database/prisma";
import { toDateKey } from "@/lib/date/date";
import { parseEntryFilters } from "@/lib/entry/entry-filters";
import { getRefundShare } from "@/lib/entry/refund";
import { parseText } from "@/lib/input/input";
import { formatMoney } from "@/lib/money/money";
import { getEntryWhere } from "@/services/entry/entry-where";
import type {
  EntryInput,
  RefundedExpense,
  RefundTarget,
} from "@/types/entry/entry.types";

function getTargetSelect(refundId: string | null) {
  return {
    id: true,
    title: true,
    date: true,
    amount: true,
    accountId: true,
    refunds: {
      where: refundId ? { id: { not: refundId } } : {},
      select: { amount: true },
    },
  } satisfies Prisma.EntrySelect;
}

function toTarget({
  refunds,
  ...entry
}: Prisma.EntryGetPayload<{
  select: ReturnType<typeof getTargetSelect>;
}>): RefundTarget {
  const amount = Number(entry.amount);
  const refunded = refunds.reduce(
    (total, refund) => total + Number(refund.amount),
    0,
  );

  return {
    ...entry,
    amount,
    date: toDateKey(entry.date),
    left: Math.max(amount - refunded, 0),
  };
}

export async function getRefundTarget(
  userId: string,
  id: string,
  refundId: string | null = null,
): Promise<RefundTarget | null> {
  const entry =
    id === refundId
      ? null
      : await prisma.entry.findFirst({
          where: { id, userId, type: "EXPENSE" },
          select: getTargetSelect(refundId),
        });
  return entry ? toTarget(entry) : null;
}

export async function findRefundTargets(
  userId: string,
  query: unknown,
  refundId: string | null,
): Promise<RefundTarget[]> {
  const filters = parseEntryFilters({
    q: parseText(query, SEARCH_LENGTH),
    type: "EXPENSE",
  });
  const entries = await prisma.entry.findMany({
    where: getEntryWhere(userId, filters),
    select: getTargetSelect(refundId),
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take: REFUND_RESULTS,
  });
  return entries.map(toTarget).filter(({ left }) => left > 0);
}

export async function findRefundProblem(
  userId: string,
  id: string | null,
  input: EntryInput,
) {
  const [linked, target] = await Promise.all([
    id
      ? prisma.entry.aggregate({
          where: { userId, refundOfId: id },
          _sum: { amount: true },
        })
      : null,
    input.refundOfId ? getRefundTarget(userId, input.refundOfId, id) : null,
  ]);
  const refunded = Number(linked?._sum.amount ?? 0);

  if (refunded && input.type !== "EXPENSE") {
    return "This expense has refunds. Unlink them before changing its type.";
  }

  if (refunded > input.amount) {
    return `${formatMoney(refunded)} of this was refunded, so it can't be less than that.`;
  }

  if (input.refundOfId && !target) {
    return "The expense it refunds no longer exists.";
  }

  return target && input.amount > target.left
    ? `Only ${formatMoney(target.left)} of ${target.title} is left to refund.`
    : null;
}

export async function getRefundedExpenses(
  where: Prisma.EntryWhereInput,
): Promise<RefundedExpense[]> {
  const expenses = await prisma.entry.findMany({
    where: {
      AND: [
        where,
        {
          type: "EXPENSE",
          isRecord: false,
          refunds: { some: { isRecord: false } },
        },
      ],
    },
    select: {
      date: true,
      categoryId: true,
      accountId: true,
      amount: true,
      myShare: true,
      tags: { select: { id: true } },
      refunds: { where: { isRecord: false }, select: { amount: true } },
    },
  });

  return expenses.map(
    ({ date, categoryId, accountId, amount, myShare, tags, refunds }) => ({
      date: toDateKey(date),
      categoryId,
      accountId,
      tagIds: tags.map(({ id }) => id),
      refunded: getRefundShare(
        refunds.reduce((total, refund) => total + Number(refund.amount), 0),
        Number(amount),
        Number(myShare),
      ),
    }),
  );
}

export function sumRefunds(expenses: RefundedExpense[]) {
  return expenses.reduce((total, { refunded }) => total + refunded, 0);
}
