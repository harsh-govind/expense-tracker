import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import {
  REFUND_RESULTS,
  SEARCH_LENGTH,
} from "@/constants/entry/entry.constants";
import { prisma } from "@/lib/database/prisma";
import { toDateKey } from "@/lib/date/date";
import { parseEntryFilters } from "@/lib/entry/entry-filters";
import { NEWEST_FIRST } from "@/lib/entry/entry-order";
import { getRefundShare, splitRefund } from "@/lib/entry/refund";
import { parseText } from "@/lib/input/input";
import { formatMoney } from "@/lib/money/money";
import { getEntryWhere } from "@/services/entry/entry-where";
import type {
  EntryInput,
  RefundedExpense,
  RefundTarget,
  SharedRefund,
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
    orderBy: NEWEST_FIRST,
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

export async function getSharedRefunds(
  userId: string,
  personId?: string,
): Promise<SharedRefund[]> {
  const expenses = await prisma.entry.findMany({
    where: {
      userId,
      type: "EXPENSE",
      isRecord: false,
      refunds: { some: { isRecord: false } },
      OR: [
        { paidById: personId ?? { not: null } },
        {
          paidById: null,
          shares: { some: { personId: personId ?? { not: null } } },
        },
      ],
    },
    select: {
      title: true,
      amount: true,
      myShare: true,
      paidById: true,
      shares: {
        where: { personId: { not: null } },
        select: { personId: true, amount: true },
        orderBy: { id: "asc" },
      },
      refunds: {
        where: { isRecord: false },
        select: { id: true, amount: true, date: true, createdAt: true },
        orderBy: [{ date: "asc" }, { createdAt: "asc" }],
      },
    },
  });
  const refunds: SharedRefund[] = [];

  for (const { title, paidById, ...expense } of expenses) {
    const amount = Number(expense.amount);
    const myShare = Number(expense.myShare);
    // When someone else paid, everyone else's part of the money goes to them.
    const people = paidById
      ? [{ personId: paidById, share: amount - myShare }]
      : expense.shares.map((share) => ({
          personId: share.personId,
          share: Number(share.amount),
        }));
    const split = (refunded: number) =>
      splitRefund(
        refunded,
        amount,
        myShare,
        people.map(({ share }) => share),
      );
    let refunded = 0;

    for (const refund of expense.refunds) {
      const before = split(refunded);
      refunded += Number(refund.amount);
      const after = split(refunded);

      people.forEach((person, index) => {
        const part = after[index] - before[index];

        if (
          part &&
          person.personId &&
          (!personId || personId === person.personId)
        ) {
          refunds.push({
            id: refund.id,
            personId: person.personId,
            title,
            amount: Number(refund.amount),
            part,
            date: toDateKey(refund.date),
            createdAt: refund.createdAt,
          });
        }
      });
    }
  }

  return refunds;
}
