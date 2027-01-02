import "server-only";

import { prisma } from "@/lib/database/prisma";
import { isDuplicateError } from "@/lib/database/prisma-errors";
import { fromDateKey, toDateKey } from "@/lib/date/date";
import { parseTone } from "@/lib/icon/icon-input";
import { formatMoney } from "@/lib/money/money";
import { getSharedRefunds } from "@/services/entry/refund.service";
import { track } from "@/services/history/history-recorder";
import type { ActionResult, SaveResult } from "@/types/action/action.types";
import type {
  CreatePersonResult,
  PersonHistoryItem,
  PersonInput,
  PersonView,
  SettlementInput,
} from "@/types/person/person.types";

const DUPLICATE_PERSON = "You already have someone with that name.";

export async function getPeople(userId: string): Promise<PersonView[]> {
  const [people, lent, borrowed, settlements, refunds] = await Promise.all([
    prisma.person.findMany({ where: { userId }, orderBy: { name: "asc" } }),
    prisma.entryShare.groupBy({
      by: ["personId"],
      where: {
        personId: { not: null },
        entry: { userId, paidById: null, isRecord: false },
      },
      _sum: { amount: true },
    }),
    prisma.entry.groupBy({
      by: ["paidById"],
      where: { userId, paidById: { not: null }, isRecord: false },
      _sum: { myShare: true },
    }),
    prisma.settlement.groupBy({
      by: ["personId", "direction"],
      where: { userId },
      _sum: { amount: true },
    }),
    getSharedRefunds(userId),
  ]);
  const balances = new Map<string, number>();

  function add(personId: string | null, amount: number) {
    if (personId) {
      balances.set(personId, (balances.get(personId) ?? 0) + amount);
    }
  }

  for (const row of lent) {
    add(row.personId, Number(row._sum.amount ?? 0));
  }

  for (const row of borrowed) {
    add(row.paidById, -Number(row._sum.myShare ?? 0));
  }

  for (const { personId, part } of refunds) {
    add(personId, -part);
  }

  for (const row of settlements) {
    const amount = Number(row._sum.amount ?? 0);
    add(row.personId, row.direction === "PAID" ? amount : -amount);
  }

  return people.map(({ id, name, tone }) => ({
    id,
    name,
    tone: parseTone(tone),
    balance: balances.get(id) ?? 0,
  }));
}

export async function getPersonHistory(
  userId: string,
  personId: string,
): Promise<PersonHistoryItem[]> {
  const [entries, settlements, refunds] = await Promise.all([
    prisma.entry.findMany({
      where: {
        userId,
        isRecord: false,
        OR: [
          { paidById: personId },
          { paidById: null, shares: { some: { personId } } },
        ],
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: { shares: { where: { personId } } },
    }),
    prisma.settlement.findMany({
      where: { userId, personId },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    }),
    getSharedRefunds(userId, personId),
  ]);

  const items = [
    ...entries.map((entry) => {
      const amount = formatMoney(Number(entry.amount));
      const item: PersonHistoryItem = {
        id: entry.id,
        kind: "entry",
        title: entry.title,
        detail: entry.paidById ? `They paid ${amount}` : `You paid ${amount}`,
        date: toDateKey(entry.date),
        change: entry.paidById
          ? -Number(entry.myShare)
          : Number(entry.shares[0]?.amount ?? 0),
      };
      return { item, createdAt: entry.createdAt };
    }),
    ...refunds.map(({ id, title, amount, part, date, createdAt }) => {
      const item: PersonHistoryItem = {
        id,
        kind: "refund",
        title: `Refund: ${title}`,
        detail: `You got ${formatMoney(amount)} back`,
        date,
        change: -part,
      };
      return { item, createdAt };
    }),
    ...settlements.map((settlement) => {
      const item: PersonHistoryItem = {
        id: settlement.id,
        kind: "settlement",
        title:
          settlement.direction === "PAID" ? "You paid them" : "They paid you",
        detail: settlement.note || "Settled up",
        date: toDateKey(settlement.date),
        change:
          settlement.direction === "PAID"
            ? Number(settlement.amount)
            : -Number(settlement.amount),
        settlement: {
          direction: settlement.direction,
          amount: Number(settlement.amount),
          note: settlement.note,
          accountId: settlement.accountId,
        },
      };
      return { item, createdAt: settlement.createdAt };
    }),
  ];

  return items
    .sort(
      (a, b) =>
        b.item.date.localeCompare(a.item.date) ||
        b.createdAt.getTime() - a.createdAt.getTime(),
    )
    .map(({ item }) => item);
}

async function insertPerson(
  userId: string,
  input: PersonInput,
): Promise<CreatePersonResult> {
  try {
    const { id } = await prisma.person.create({ data: { ...input, userId } });
    return { ok: true, id, person: { ...input, id, balance: 0 } };
  } catch (error) {
    if (isDuplicateError(error)) {
      return { ok: false, error: DUPLICATE_PERSON };
    }

    throw error;
  }
}

async function writePerson(
  userId: string,
  id: string,
  input: PersonInput,
): Promise<ActionResult> {
  try {
    const { count } = await prisma.person.updateMany({
      where: { id, userId },
      data: input,
    });
    return count
      ? { ok: true }
      : { ok: false, error: "That person no longer exists." };
  } catch (error) {
    if (isDuplicateError(error)) {
      return { ok: false, error: DUPLICATE_PERSON };
    }

    throw error;
  }
}

async function deletePerson(userId: string, id: string): Promise<ActionResult> {
  const { count } = await prisma.person.deleteMany({
    where: {
      id,
      userId,
      shares: { none: {} },
      paidEntries: { none: {} },
      settlements: { none: {} },
    },
  });

  return count
    ? { ok: true }
    : {
        ok: false,
        error: "You share entries with them, so they have to stay.",
      };
}

async function writeSettlement(
  userId: string,
  id: string | null,
  { personId, accountId, date, ...fields }: SettlementInput,
): Promise<SaveResult> {
  const [people, accounts] = await Promise.all([
    prisma.person.count({ where: { id: personId, userId } }),
    accountId
      ? prisma.moneyAccount.count({ where: { id: accountId, userId } })
      : 1,
  ]);

  if (!people || !accounts) {
    return { ok: false, error: "That person or account no longer exists." };
  }

  const data = { ...fields, accountId, date: fromDateKey(date) };

  if (!id) {
    const settlement = await prisma.settlement.create({
      data: { ...data, userId, personId },
      select: { id: true },
    });
    return { ok: true, id: settlement.id };
  }

  const { count } = await prisma.settlement.updateMany({
    where: { id, userId, personId },
    data,
  });
  return count
    ? { ok: true, id }
    : { ok: false, error: "That settlement no longer exists." };
}

async function deleteSettlement(
  userId: string,
  id: string,
): Promise<ActionResult> {
  const { count } = await prisma.settlement.deleteMany({
    where: { id, userId },
  });
  return count
    ? { ok: true }
    : { ok: false, error: "That settlement no longer exists." };
}

export function updatePerson(
  userId: string,
  id: string,
  input: PersonInput,
): Promise<ActionResult> {
  return track(userId, "PERSON", id, () => writePerson(userId, id, input));
}

export function removePerson(
  userId: string,
  id: string,
): Promise<ActionResult> {
  return track(userId, "PERSON", id, () => deletePerson(userId, id));
}

export function saveSettlement(
  userId: string,
  id: string | null,
  input: SettlementInput,
): Promise<SaveResult> {
  return track(userId, "SETTLEMENT", id, () =>
    writeSettlement(userId, id, input),
  );
}

export function removeSettlement(
  userId: string,
  id: string,
): Promise<ActionResult> {
  return track(userId, "SETTLEMENT", id, () => deleteSettlement(userId, id));
}

export function createPerson(
  userId: string,
  input: PersonInput,
): Promise<CreatePersonResult> {
  return track(userId, "PERSON", null, () => insertPerson(userId, input));
}
