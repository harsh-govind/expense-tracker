import "server-only";

import { cache } from "react";

import { prisma } from "@/lib/database/prisma";
import { addLimits } from "@/lib/account/shared-limit";
import { parseTone } from "@/lib/icon/icon-input";
import { findLimitProblem } from "@/services/account/shared-limit.service";
import { track } from "@/services/history/history-recorder";
import type { AccountInput, AccountView } from "@/types/account/account.types";
import type { ActionResult, SaveResult } from "@/types/action/action.types";

const MISSING_ACCOUNT = "That account no longer exists.";

export const getAccounts = cache(
  async (userId: string): Promise<AccountView[]> => {
    const [accounts, outgoing, incoming, settlements] = await Promise.all([
      prisma.moneyAccount.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
      }),
      prisma.entry.groupBy({
        by: ["accountId", "type"],
        where: { userId, accountId: { not: null }, isRecord: false },
        _sum: { amount: true },
      }),
      prisma.entry.groupBy({
        by: ["toAccountId"],
        where: { userId, toAccountId: { not: null }, isRecord: false },
        _sum: { amount: true },
      }),
      prisma.settlement.groupBy({
        by: ["accountId", "direction"],
        where: { userId, accountId: { not: null } },
        _sum: { amount: true },
      }),
    ]);
    const owners = new Map(
      accounts.map(({ id, linkedAccountId }) => [id, linkedAccountId ?? id]),
    );
    const balances = new Map(
      accounts.map(({ id, openingBalance }) => [id, Number(openingBalance)]),
    );

    function add(
      accountId: string | null,
      amount: bigint | null,
      sign: 1 | -1,
    ) {
      const owner = owners.get(accountId ?? "");

      if (owner) {
        balances.set(
          owner,
          (balances.get(owner) ?? 0) + sign * Number(amount ?? 0),
        );
      }
    }

    for (const row of outgoing) {
      add(row.accountId, row._sum.amount, row.type === "INCOME" ? 1 : -1);
    }

    for (const row of incoming) {
      add(row.toAccountId, row._sum.amount, 1);
    }

    for (const row of settlements) {
      add(
        row.accountId,
        row._sum.amount,
        row.direction === "RECEIVED" ? 1 : -1,
      );
    }

    return addLimits(
      accounts.map((account) => ({
        id: account.id,
        name: account.name,
        type: account.type,
        tone: parseTone(account.tone),
        lastFour: account.lastFour,
        openingBalance: Number(account.openingBalance),
        creditLimit:
          account.creditLimit === null ? null : Number(account.creditLimit),
        statementDay: account.statementDay,
        dueDay: account.dueDay,
        linkedAccountId: account.linkedAccountId,
        limitAccountId: account.limitAccountId,
        balance: balances.get(owners.get(account.id) ?? account.id) ?? 0,
        isArchived: account.archivedAt !== null,
      })),
    );
  },
);

async function isLinkable(userId: string, accountId: string | null) {
  if (!accountId) {
    return true;
  }

  const count = await prisma.moneyAccount.count({
    where: { id: accountId, userId, type: "BANK", archivedAt: null },
  });
  return count === 1;
}

async function insertAccount(
  userId: string,
  input: AccountInput,
): Promise<SaveResult> {
  if (!(await isLinkable(userId, input.linkedAccountId))) {
    return { ok: false, error: "Pick one of your bank accounts." };
  }

  const problem = await findLimitProblem(userId, null, input.limitAccountId);

  if (problem) {
    return { ok: false, error: problem };
  }

  const { id } = await prisma.moneyAccount.create({
    data: { ...input, userId },
  });
  return { ok: true, id };
}

async function writeAccount(
  userId: string,
  id: string,
  input: AccountInput,
): Promise<ActionResult> {
  const { type, ...data } = input;

  if (!(await isLinkable(userId, input.linkedAccountId))) {
    return { ok: false, error: "Pick one of your bank accounts." };
  }

  const problem = await findLimitProblem(userId, id, input.limitAccountId);

  if (problem) {
    return { ok: false, error: problem };
  }

  const { count } = await prisma.moneyAccount.updateMany({
    where: { id, userId, type },
    data,
  });
  return count ? { ok: true } : { ok: false, error: MISSING_ACCOUNT };
}

async function deleteAccount(
  userId: string,
  id: string,
): Promise<ActionResult> {
  const account = await prisma.moneyAccount.findFirst({
    where: { id, userId },
    select: {
      debitCards: { where: { archivedAt: null }, select: { id: true } },
      limitCards: { where: { archivedAt: null }, select: { name: true } },
      _count: {
        select: {
          entries: true,
          incoming: true,
          settlements: true,
          debitCards: true,
          limitCards: true,
          budgets: true,
        },
      },
    },
  });

  if (!account) {
    return { ok: false, error: MISSING_ACCOUNT };
  }

  if (account.debitCards.length) {
    return { ok: false, error: "Remove its debit card first." };
  }

  if (account.limitCards.length) {
    const names = account.limitCards.map(({ name }) => name).join(", ");
    return {
      ok: false,
      error: `Its limit is shared with ${names}. Give them their own limit first.`,
    };
  }

  if (Object.values(account._count).some(Boolean)) {
    await prisma.moneyAccount.update({
      where: { id },
      data: { archivedAt: new Date() },
    });
  } else {
    await prisma.moneyAccount.delete({ where: { id } });
  }

  return { ok: true };
}

async function unarchiveAccount(
  userId: string,
  id: string,
): Promise<ActionResult> {
  const account = await prisma.moneyAccount.findFirst({
    where: { id, userId },
    select: { linkedAccountId: true, limitAccountId: true },
  });

  if (!account) {
    return { ok: false, error: MISSING_ACCOUNT };
  }

  if (!(await isLinkable(userId, account.linkedAccountId))) {
    return { ok: false, error: "Restore its bank account first." };
  }

  if (await findLimitProblem(userId, id, account.limitAccountId)) {
    return {
      ok: false,
      error: "Restore the card it shares a limit with first.",
    };
  }

  await prisma.moneyAccount.update({
    where: { id },
    data: { archivedAt: null },
  });
  return { ok: true };
}

export function createAccount(
  userId: string,
  input: AccountInput,
): Promise<SaveResult> {
  return track(userId, "ACCOUNT", null, () => insertAccount(userId, input));
}

export function updateAccount(
  userId: string,
  id: string,
  input: AccountInput,
): Promise<ActionResult> {
  return track(userId, "ACCOUNT", id, () => writeAccount(userId, id, input));
}

export function removeAccount(
  userId: string,
  id: string,
): Promise<ActionResult> {
  return track(userId, "ACCOUNT", id, () => deleteAccount(userId, id));
}

export function restoreAccount(
  userId: string,
  id: string,
): Promise<ActionResult> {
  return track(userId, "ACCOUNT", id, () => unarchiveAccount(userId, id));
}
