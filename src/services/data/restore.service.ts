import "server-only";

import { randomUUID } from "node:crypto";

import type { Prisma } from "@/generated/prisma/client";
import type { Backup } from "@/lib/data/backup";
import { prisma } from "@/lib/database/prisma";
import { recordEvent } from "@/services/history/history-recorder";
import type { BackupResult } from "@/types/data/data.types";

const BATCH = 1000;

const TIMEOUT_MS = 120_000;

interface Known {
  id: string;
  userId: string;
}

function toBatches<Item>(items: Item[]) {
  return Array.from({ length: Math.ceil(items.length / BATCH) }, (_, index) =>
    items.slice(index * BATCH, (index + 1) * BATCH),
  );
}

async function findKnown(
  ids: string[],
  find: (ids: string[]) => Promise<Known[]>,
) {
  const known = new Map<string, string>();

  for (const batch of toBatches(ids)) {
    for (const { id, userId } of await find(batch)) {
      known.set(id, userId);
    }
  }

  return known;
}

function omit<Item extends object, Key extends keyof Item>(
  item: Item,
  ...keys: Key[]
) {
  return Object.fromEntries(
    Object.entries(item).filter(([key]) => !keys.includes(key as Key)),
  ) as Omit<Item, Key>;
}

class IdMap {
  private readonly ids = new Map<string, string>();

  readonly added = new Set<string>();

  constructor(
    userId: string,
    items: { id: string }[],
    known: Map<string, string>,
    match: (id: string) => string | undefined = () => undefined,
  ) {
    for (const { id } of items) {
      const owner = known.get(id);
      const existing = owner === userId ? id : match(id);

      if (existing) {
        this.ids.set(id, existing);
      } else {
        this.ids.set(id, owner ? randomUUID() : id);
        this.added.add(id);
      }
    }
  }

  get(id: string | null | undefined) {
    return (id && this.ids.get(id)) || null;
  }

  own(id: string) {
    return this.ids.get(id) ?? id;
  }
}

export async function restoreBackup(
  userId: string,
  backup: Backup,
): Promise<BackupResult> {
  const pick = { id: true, userId: true } as const;
  const where = (ids: string[]) => ({
    where: { id: { in: ids } },
    select: pick,
  });
  const toIds = (items: { id: string }[]) => items.map(({ id }) => id);
  const [mine, known] = await Promise.all([
    Promise.all([
      prisma.category.findMany({ where: { userId } }),
      prisma.person.findMany({ where: { userId } }),
      prisma.moneyAccount.findMany({
        where: { userId },
        include: {
          _count: {
            select: { entries: true, incoming: true, settlements: true },
          },
        },
      }),
    ]),
    Promise.all([
      findKnown(toIds(backup.categories), (ids) =>
        prisma.category.findMany(where(ids)),
      ),
      findKnown(toIds(backup.people), (ids) =>
        prisma.person.findMany(where(ids)),
      ),
      findKnown(toIds(backup.accounts), (ids) =>
        prisma.moneyAccount.findMany(where(ids)),
      ),
      findKnown(toIds(backup.recurring), (ids) =>
        prisma.recurring.findMany(where(ids)),
      ),
      findKnown(toIds(backup.entries), (ids) =>
        prisma.entry.findMany(where(ids)),
      ),
      findKnown(toIds(backup.settlements), (ids) =>
        prisma.settlement.findMany(where(ids)),
      ),
      findKnown(toIds(backup.budgets), (ids) =>
        prisma.budget.findMany(where(ids)),
      ),
      findKnown(toIds(backup.goals), (ids) => prisma.goal.findMany(where(ids))),
    ]),
  ]);
  const [myCategories, myPeople, myAccounts] = mine;
  const source = <Item extends { id: string }>(items: Item[], id: string) =>
    items.find((item) => item.id === id);
  const categories = new IdMap(userId, backup.categories, known[0], (id) => {
    const item = source(backup.categories, id);
    return myCategories.find(
      ({ name, type }) => name === item?.name && type === item.type,
    )?.id;
  });
  const people = new IdMap(userId, backup.people, known[1], (id) => {
    const item = source(backup.people, id);
    return myPeople.find(({ name }) => name === item?.name)?.id;
  });
  const isUnused = ({ _count }: (typeof myAccounts)[number]) =>
    _count.entries + _count.incoming + _count.settlements === 0;
  const accounts = new IdMap(userId, backup.accounts, known[2], (id) => {
    const item = source(backup.accounts, id);
    return myAccounts.find(
      (account) =>
        account.name === item?.name &&
        account.type === item.type &&
        isUnused(account),
    )?.id;
  });
  const recurring = new IdMap(userId, backup.recurring, known[3]);
  const entries = new IdMap(userId, backup.entries, known[4]);
  const settlements = new IdMap(userId, backup.settlements, known[5]);
  const budgets = new IdMap(userId, backup.budgets, known[6]);
  const goals = new IdMap(userId, backup.goals, known[7]);
  const added = <Item extends { id: string }>(items: Item[], map: IdMap) =>
    items.filter(({ id }) => map.added.has(id));
  const newEntries = added(backup.entries, entries).filter(
    ({ shares, paidById, accountId, toAccountId }) =>
      (!paidById || people.get(paidById)) &&
      (!accountId || accounts.get(accountId)) &&
      (!toAccountId || accounts.get(toAccountId)) &&
      shares.every(({ personId }) => !personId || people.get(personId)),
  );
  const newSettlements = added(backup.settlements, settlements).filter(
    ({ personId }) => people.get(personId),
  );

  await prisma.$transaction(
    async (db) => {
      await db.category.createMany({
        data: added(backup.categories, categories).map((item) => ({
          ...item,
          id: categories.own(item.id),
          userId,
        })),
      });
      await db.person.createMany({
        data: added(backup.people, people).map((item) => ({
          ...item,
          id: people.own(item.id),
          userId,
        })),
      });
      await db.tag.createMany({
        data: backup.tags.map(({ name }) => ({ name, userId })),
        skipDuplicates: true,
      });
      const tags = new Map(
        (await db.tag.findMany({ where: { userId } })).map(({ id, name }) => [
          name,
          id,
        ]),
      );
      const toTags = (items: { name: string }[]) => ({
        connect: items.flatMap(({ name }) => {
          const id = tags.get(name);
          return id ? { id } : [];
        }),
      });

      for (const item of backup.accounts) {
        const id = accounts.own(item.id);
        const fields = omit(item, "linkedAccountId", "limitAccountId");

        if (accounts.added.has(item.id)) {
          await db.moneyAccount.create({ data: { ...fields, id, userId } });
        } else if (
          myAccounts.some((account) => account.id === id && isUnused(account))
        ) {
          await db.moneyAccount.update({
            where: { id, userId },
            data: {
              openingBalance: item.openingBalance,
              creditLimit: item.creditLimit,
              statementDay: item.statementDay,
              dueDay: item.dueDay,
              lastFour: item.lastFour,
            },
          });
        }
      }

      for (const item of added(backup.accounts, accounts)) {
        if (item.linkedAccountId || item.limitAccountId) {
          await db.moneyAccount.update({
            where: { id: accounts.own(item.id), userId },
            data: {
              linkedAccountId: accounts.get(item.linkedAccountId),
              limitAccountId: accounts.get(item.limitAccountId),
            },
          });
        }
      }

      await db.recurring.createMany({
        data: added(backup.recurring, recurring).map((item) => ({
          ...item,
          id: recurring.own(item.id),
          userId,
          template: {
            ...item.template,
            accountId: accounts.get(item.template.accountId),
            toAccountId: accounts.get(item.template.toAccountId),
            categoryId: categories.get(item.template.categoryId),
            paidById: people.get(item.template.paidById),
            participants: item.template.participants.map(
              ({ personId, value }) => ({
                personId: people.get(personId),
                value,
              }),
            ),
          } as Prisma.InputJsonObject,
        })),
      });

      for (const batch of toBatches(newEntries)) {
        await db.entry.createMany({
          data: batch.map((item) => ({
            ...omit(item, "tags", "shares", "refundOfId"),
            id: entries.own(item.id),
            userId,
            accountId: accounts.get(item.accountId),
            toAccountId: accounts.get(item.toAccountId),
            categoryId: categories.get(item.categoryId),
            paidById: people.get(item.paidById),
            recurringId: recurring.get(item.recurringId),
            recurringOn: recurring.get(item.recurringId)
              ? item.recurringOn
              : null,
          })),
        });
        await db.entryShare.createMany({
          data: batch.flatMap(({ id, shares }) =>
            shares.map((share) => ({
              ...share,
              entryId: entries.own(id),
              personId: people.get(share.personId),
            })),
          ),
        });
      }

      for (const item of newEntries) {
        const refundOfId = entries.get(item.refundOfId);

        if (refundOfId && item.type === "INCOME") {
          const expense = await db.entry.count({
            where: { id: refundOfId, userId, type: "EXPENSE" },
          });

          if (expense) {
            await db.entry.update({
              where: { id: entries.own(item.id), userId },
              data: { refundOfId },
            });
          }
        }
      }

      const byTag = new Map<string, { id: string }[]>();

      for (const { id, tags: items } of newEntries) {
        for (const { name } of items) {
          byTag.set(name, [
            ...(byTag.get(name) ?? []),
            { id: entries.own(id) },
          ]);
        }
      }

      for (const [name, connect] of byTag) {
        const id = tags.get(name);

        for (const batch of id ? toBatches(connect) : []) {
          await db.tag.update({
            where: { id, userId },
            data: { entries: { connect: batch } },
          });
        }
      }

      await db.settlement.createMany({
        data: newSettlements.map((item) => ({
          ...item,
          id: settlements.own(item.id),
          userId,
          personId: people.own(item.personId),
          accountId: accounts.get(item.accountId),
        })),
      });

      for (const item of added(backup.budgets, budgets)) {
        const findIds = (
          items: { name: string }[],
          options: { id: string; name: string }[],
          map: IdMap,
        ) =>
          items.flatMap(({ name }) => {
            const option = options.find((candidate) => candidate.name === name);
            return option ? { id: map.own(option.id) } : [];
          });
        await db.budget.create({
          data: {
            ...item,
            id: budgets.own(item.id),
            userId,
            limits: { createMany: { data: item.limits } },
            categories: {
              connect: findIds(
                item.categories,
                backup.categories.filter(({ type }) => type === "EXPENSE"),
                categories,
              ),
            },
            accounts: {
              connect: findIds(item.accounts, backup.accounts, accounts),
            },
            tags: toTags(item.tags),
          },
        });
      }

      for (const { deposits, ...item } of added(backup.goals, goals)) {
        await db.goal.create({
          data: {
            ...item,
            id: goals.own(item.id),
            userId,
            deposits: {
              createMany: {
                data: deposits.map((deposit) => omit(deposit, "id")),
              },
            },
          },
        });
      }
    },
    { timeout: TIMEOUT_MS, maxWait: TIMEOUT_MS },
  );

  const lines = [
    { count: newEntries.length, one: "entry", many: "entries" },
    { count: accounts.added.size, one: "account", many: "accounts" },
    { count: people.added.size, one: "person", many: "people" },
    { count: categories.added.size, one: "category", many: "categories" },
    { count: newSettlements.length, one: "settlement", many: "settlements" },
    { count: budgets.added.size, one: "budget", many: "budgets" },
    {
      count: recurring.added.size,
      one: "recurring entry",
      many: "recurring entries",
    },
    { count: goals.added.size, one: "goal", many: "goals" },
  ]
    .filter(({ count }) => count)
    .map(({ count, one, many }) => `${count} ${count === 1 ? one : many}`);

  if (lines.length) {
    await recordEvent(userId, {
      action: "RESTORE",
      area: "IMPORT",
      itemId: null,
      title: "of a backup",
      changes: [{ field: "Added", before: null, after: lines }],
    });
  }

  return { ok: true, added: lines };
}
