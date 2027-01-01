import "server-only";

import { prisma } from "@/lib/database/prisma";

export async function findLimitProblem(
  userId: string,
  id: string | null,
  limitAccountId: string | null,
) {
  if (!limitAccountId) {
    return null;
  }

  const [owner, sharing] = await Promise.all([
    prisma.moneyAccount.count({
      where: {
        id: limitAccountId,
        userId,
        type: "CREDIT_CARD",
        archivedAt: null,
        limitAccountId: null,
      },
    }),
    id
      ? prisma.moneyAccount.count({ where: { userId, limitAccountId: id } })
      : 0,
  ]);

  if (!owner || limitAccountId === id) {
    return "Pick a card in use that has its own limit.";
  }

  return sharing ? "Other cards already share this card's limit." : null;
}
