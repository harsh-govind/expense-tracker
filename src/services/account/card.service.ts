import "server-only";

import { getCardDates } from "@/lib/account/card-cycle";
import { prisma } from "@/lib/database/prisma";
import { fromDateKey, todayKey } from "@/lib/date/date";
import { parseTone } from "@/lib/icon/icon-input";
import type { CardCycle } from "@/types/account/account.types";

export async function getCardCycles(
  userId: string,
  today = todayKey(),
): Promise<CardCycle[]> {
  const cards = await prisma.moneyAccount.findMany({
    where: {
      userId,
      type: "CREDIT_CARD",
      archivedAt: null,
      statementDay: { not: null },
      dueDay: { not: null },
    },
    orderBy: { createdAt: "asc" },
  });

  return Promise.all(
    cards.map(async (card) => {
      const dates = getCardDates(card.statementDay!, card.dueDay!, today);
      const closed = { lte: fromDateKey(dates.statementOn) };
      const open = { gt: fromDateKey(dates.statementOn) };
      const sumEntries = async (
        where: { accountId: string } | { toAccountId: string },
        date: typeof closed | typeof open,
        types: ("EXPENSE" | "INCOME" | "TRANSFER")[],
      ) =>
        Number(
          (
            await prisma.entry.aggregate({
              where: {
                ...where,
                userId,
                date,
                isRecord: false,
                type: { in: types },
              },
              _sum: { amount: true },
            })
          )._sum.amount ?? 0,
        );
      const sumSettled = async (
        date: typeof closed | typeof open,
        direction: "PAID" | "RECEIVED",
      ) =>
        Number(
          (
            await prisma.settlement.aggregate({
              where: { userId, accountId: card.id, date, direction },
              _sum: { amount: true },
            })
          )._sum.amount ?? 0,
        );
      const from = { accountId: card.id };
      const to = { toAccountId: card.id };
      const [
        spentBefore,
        refundedBefore,
        paidBefore,
        settledOutBefore,
        settledInBefore,
        spentSince,
        refundedSince,
        paidSince,
        settledOutSince,
        settledInSince,
      ] = await Promise.all([
        sumEntries(from, closed, ["EXPENSE", "TRANSFER"]),
        sumEntries(from, closed, ["INCOME"]),
        sumEntries(to, closed, ["TRANSFER"]),
        sumSettled(closed, "PAID"),
        sumSettled(closed, "RECEIVED"),
        sumEntries(from, open, ["EXPENSE", "TRANSFER"]),
        sumEntries(from, open, ["INCOME"]),
        sumEntries(to, open, ["TRANSFER"]),
        sumSettled(open, "PAID"),
        sumSettled(open, "RECEIVED"),
      ]);
      const statementDue = Math.max(
        0,
        spentBefore +
          settledOutBefore -
          refundedBefore -
          paidBefore -
          settledInBefore -
          Number(card.openingBalance),
      );

      return {
        ...dates,
        accountId: card.id,
        name: card.name,
        tone: parseTone(card.tone),
        statementDue,
        remaining: Math.max(
          0,
          statementDue - paidSince - refundedSince - settledInSince,
        ),
        spentSince: spentSince + settledOutSince,
      };
    }),
  );
}
