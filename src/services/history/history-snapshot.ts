import "server-only";

import { ACCOUNT_TYPES } from "@/constants/account/account.constants";
import { BUDGET_PERIODS } from "@/constants/budget/budget.constants";
import { ENTRY_TYPES } from "@/constants/entry/entry.constants";
import { prisma } from "@/lib/database/prisma";
import { formatDate, toDateKey } from "@/lib/date/date";
import { formatMoney, toMoneyInput } from "@/lib/money/money";
import type {
  HistoryArea,
  HistorySnapshot,
} from "@/types/history/history.types";

type TrackedArea = Exclude<HistoryArea, "ACCESS">;

type Snapshot = (userId: string, id: string) => Promise<HistorySnapshot | null>;

const name = { select: { name: true } } as const;

function showDate(date: Date | null) {
  return date
    ? formatDate(toDateKey(date), {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;
}

function showMoney(amount: bigint | null) {
  return amount === null ? null : formatMoney(Number(amount));
}

function showUsage(count: number) {
  return count ? `${count} ${count === 1 ? "entry" : "entries"}` : null;
}

const SNAPSHOTS: Record<TrackedArea, Snapshot> = {
  ENTRY: async (userId, id) => {
    const entry = await prisma.entry.findFirst({
      where: { id, userId },
      include: {
        account: name,
        toAccount: name,
        category: name,
        paidBy: name,
        tags: { select: { name: true }, orderBy: { name: "asc" } },
        shares: { include: { person: name }, orderBy: { id: "asc" } },
      },
    });

    return entry
      ? {
          title: entry.title,
          fields: [
            ["Title", entry.title],
            [
              "Type",
              ENTRY_TYPES.find(({ value }) => value === entry.type)?.label ??
                entry.type,
            ],
            ["Amount", showMoney(entry.amount)],
            ["Date", showDate(entry.date)],
            ["Category", entry.category?.name ?? null],
            [
              entry.type === "TRANSFER" ? "From" : "Account",
              entry.account?.name ?? null,
            ],
            ["To", entry.toAccount?.name ?? null],
            ["Paid by", entry.splitMode ? (entry.paidBy?.name ?? "You") : null],
            [
              "Split",
              entry.shares
                .map(({ person, amount, percent }) => {
                  const share = percent ? ` (${toMoneyInput(percent)}%)` : "";
                  return `${person?.name ?? "You"}: ${showMoney(amount)}${share}`;
                })
                .sort(),
            ],
            ["Tags", entry.tags.map((tag) => `#${tag.name}`)],
            ["Note", entry.description || null],
          ],
        }
      : null;
  },
  BUDGET: async (userId, id) => {
    const budget = await prisma.budget.findFirst({
      where: { id, userId },
      include: {
        categories: { select: { name: true }, orderBy: { name: "asc" } },
        tags: { select: { name: true }, orderBy: { name: "asc" } },
        accounts: { select: { name: true }, orderBy: { name: "asc" } },
        limits: { orderBy: { startsOn: "desc" }, take: 1 },
      },
    });

    return budget
      ? {
          title: budget.name,
          fields: [
            ["Name", budget.name],
            ["Amount", showMoney(budget.limits[0]?.amount ?? null)],
            [
              "Repeats",
              BUDGET_PERIODS.find(({ value }) => value === budget.period)
                ?.label ?? budget.period,
            ],
            ["Starts on", showDate(budget.startsOn)],
            ["Ends on", showDate(budget.endsOn)],
            ["Categories", budget.categories.map((item) => item.name)],
            ["Tags", budget.tags.map((tag) => `#${tag.name}`)],
            ["Accounts", budget.accounts.map((item) => item.name)],
            ["Carry over", budget.rollsOver ? "On" : "Off"],
            [
              "Warning",
              budget.alertAt === null
                ? "Only when it's over"
                : `At ${budget.alertAt}%`,
            ],
            ["Status", budget.pausedAt ? "Paused" : "Running"],
          ],
        }
      : null;
  },
  PERSON: async (userId, id) => {
    const person = await prisma.person.findFirst({ where: { id, userId } });

    return person
      ? {
          title: person.name,
          fields: [
            ["Name", person.name],
            ["Color", person.tone],
          ],
        }
      : null;
  },
  SETTLEMENT: async (userId, id) => {
    const settlement = await prisma.settlement.findFirst({
      where: { id, userId },
      include: { person: name, account: name },
    });

    return settlement
      ? {
          title: `${showMoney(settlement.amount)} with ${settlement.person.name}`,
          fields: [
            ["Person", settlement.person.name],
            ["Amount", showMoney(settlement.amount)],
            [
              "Direction",
              settlement.direction === "PAID"
                ? "You paid them"
                : "They paid you",
            ],
            ["Date", showDate(settlement.date)],
            ["Account", settlement.account?.name ?? null],
            ["Note", settlement.note || null],
          ],
        }
      : null;
  },
  ACCOUNT: async (userId, id) => {
    const account = await prisma.moneyAccount.findFirst({
      where: { id, userId },
      include: { linkedAccount: name },
    });

    return account
      ? {
          title: account.name,
          fields: [
            ["Name", account.name],
            ["Type", ACCOUNT_TYPES[account.type].label],
            [
              account.type === "CREDIT_CARD"
                ? "Starting due"
                : "Starting balance",
              account.type === "DEBIT_CARD"
                ? null
                : showMoney(
                    account.type === "CREDIT_CARD"
                      ? -account.openingBalance
                      : account.openingBalance,
                  ),
            ],
            ["Credit limit", showMoney(account.creditLimit)],
            ["Last 4 digits", account.lastFour],
            ["Bank account", account.linkedAccount?.name ?? null],
            ["Color", account.tone],
            ["Status", account.archivedAt ? "Removed" : "In use"],
          ],
        }
      : null;
  },
  CATEGORY: async (userId, id) => {
    const category = await prisma.category.findFirst({
      where: { id, userId },
      include: { _count: { select: { entries: true } } },
    });

    return category
      ? {
          title: category.name,
          fields: [
            ["Name", category.name],
            ["Type", category.type === "INCOME" ? "Income" : "Expense"],
            ["Icon", category.icon],
            ["Color", category.tone],
            ["Used by", showUsage(category._count.entries)],
          ],
        }
      : null;
  },
  TAG: async (userId, id) => {
    const tag = await prisma.tag.findFirst({
      where: { id, userId },
      include: { _count: { select: { entries: true } } },
    });

    return tag
      ? {
          title: `#${tag.name}`,
          fields: [
            ["Name", `#${tag.name}`],
            ["Used by", showUsage(tag._count.entries)],
          ],
        }
      : null;
  },
};

export function takeSnapshot(userId: string, area: TrackedArea, id: string) {
  return SNAPSHOTS[area](userId, id);
}
