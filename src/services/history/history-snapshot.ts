import "server-only";

import { ACCOUNT_TYPES } from "@/constants/account/account.constants";
import { BUDGET_PERIODS } from "@/constants/budget/budget.constants";
import { ENTRY_TYPES } from "@/constants/entry/entry.constants";
import { prisma } from "@/lib/database/prisma";
import { formatClock, formatDate, toDateKey } from "@/lib/date/date";
import { formatMoney, toMoneyInput } from "@/lib/money/money";
import type { RecurringTemplate } from "@/types/recurring/recurring.types";
import type {
  TrackedArea,
  HistorySnapshot,
} from "@/types/history/history.types";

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
        attachments: {
          select: { id: true, name: true, kind: true },
          orderBy: { id: "asc" },
        },
        refundOf: { select: { title: true } },
        refunds: {
          select: { id: true, title: true, amount: true },
          orderBy: { id: "asc" },
        },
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
            ["Time", entry.time ? formatClock(entry.time) : null],
            ["Just a record", entry.isRecord ? "Yes" : null],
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
            ["Refund for", entry.refundOf?.title ?? null],
            [
              "Refunds",
              entry.refunds.map(
                ({ title, amount }) => `${title}: ${showMoney(amount)}`,
              ),
            ],
            ["Tags", entry.tags.map((tag) => `#${tag.name}`)],
            ["Note", entry.description || null],
            [
              "Attachments",
              entry.attachments.map(
                (attachment) => `${attachment.kind}: ${attachment.name}`,
              ),
            ],
          ],
          data: {
            type: entry.type,
            title: entry.title,
            description: entry.description,
            amount: Number(entry.amount),
            myShare: Number(entry.myShare),
            isRecord: entry.isRecord,
            date: toDateKey(entry.date),
            time: entry.time,
            accountId: entry.accountId,
            toAccountId: entry.toAccountId,
            categoryId: entry.categoryId,
            paidById: entry.paidById,
            splitMode: entry.splitMode,
            refundOfId: entry.refundOfId,
            refundIds: entry.refunds.map(({ id: refundId }) => refundId),
            shares: entry.shares.map(({ personId, amount, percent }) => ({
              personId,
              amount: Number(amount),
              percent,
            })),
            tags: entry.tags.map((tag) => tag.name),
            attachments: entry.attachments.map(
              ({ id: attachmentId, kind }) => ({
                id: attachmentId,
                kind,
              }),
            ),
          },
        }
      : null;
  },
  BUDGET: async (userId, id) => {
    const budget = await prisma.budget.findFirst({
      where: { id, userId },
      include: {
        categories: {
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        },
        tags: { select: { name: true }, orderBy: { name: "asc" } },
        accounts: {
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        },
        limits: { orderBy: { startsOn: "desc" } },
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
          data: {
            name: budget.name,
            period: budget.period,
            startsOn: toDateKey(budget.startsOn),
            endsOn: budget.endsOn ? toDateKey(budget.endsOn) : null,
            rollsOver: budget.rollsOver,
            alertAt: budget.alertAt,
            isPaused: budget.pausedAt !== null,
            categoryIds: budget.categories.map(
              ({ id: categoryId }) => categoryId,
            ),
            accountIds: budget.accounts.map(({ id: accountId }) => accountId),
            tags: budget.tags.map((tag) => tag.name),
            limits: budget.limits.map(({ startsOn, amount }) => ({
              startsOn: toDateKey(startsOn),
              amount: Number(amount),
            })),
          },
        }
      : null;
  },
  RECURRING: async (userId, id) => {
    const recurring = await prisma.recurring.findFirst({
      where: { id, userId },
    });

    if (!recurring) {
      return null;
    }

    const template = recurring.template as unknown as RecurringTemplate;
    const [account, toAccount, category] = await Promise.all([
      template.accountId
        ? prisma.moneyAccount.findFirst({
            where: { id: template.accountId, userId },
            select: { name: true },
          })
        : null,
      template.toAccountId
        ? prisma.moneyAccount.findFirst({
            where: { id: template.toAccountId, userId },
            select: { name: true },
          })
        : null,
      template.categoryId
        ? prisma.category.findFirst({
            where: { id: template.categoryId, userId },
            select: { name: true },
          })
        : null,
    ]);

    return {
      title: recurring.title,
      fields: [
        ["Title", recurring.title],
        ["Amount", formatMoney(template.amount)],
        [
          "Repeats",
          BUDGET_PERIODS.find(({ value }) => value === recurring.period)
            ?.label ?? recurring.period,
        ],
        ["Starts on", showDate(recurring.startsOn)],
        ["Ends on", showDate(recurring.endsOn)],
        ["Next on", showDate(recurring.nextOn)],
        ["Category", category?.name ?? null],
        ["Account", account?.name ?? null],
        ["To", toAccount?.name ?? null],
        ["Adds itself", recurring.isAutomatic ? "On" : "Off"],
        [
          "Reminder",
          recurring.remindDays === null
            ? null
            : `${recurring.remindDays} days before`,
        ],
        ["Status", recurring.pausedAt ? "Paused" : "Running"],
      ],
      data: {
        title: recurring.title,
        template: recurring.template,
        period: recurring.period,
        startsOn: toDateKey(recurring.startsOn),
        endsOn: recurring.endsOn ? toDateKey(recurring.endsOn) : null,
        nextOn: recurring.nextOn ? toDateKey(recurring.nextOn) : null,
        isAutomatic: recurring.isAutomatic,
        remindDays: recurring.remindDays,
        isPaused: recurring.pausedAt !== null,
      },
    };
  },
  GOAL: async (userId, id) => {
    const goal = await prisma.goal.findFirst({
      where: { id, userId },
      include: { deposits: { orderBy: [{ date: "asc" }, { id: "asc" }] } },
    });

    return goal
      ? {
          title: goal.name,
          fields: [
            ["Name", goal.name],
            ["Target", showMoney(goal.target)],
            ["Reach it by", showDate(goal.targetOn)],
            [
              "Saved",
              formatMoney(
                goal.deposits.reduce(
                  (total, { amount }) => total + Number(amount),
                  0,
                ),
              ),
            ],
            ["Icon", goal.icon],
            ["Color", goal.tone],
          ],
          data: {
            name: goal.name,
            icon: goal.icon,
            tone: goal.tone,
            target: Number(goal.target),
            targetOn: goal.targetOn ? toDateKey(goal.targetOn) : null,
            deposits: goal.deposits.map((deposit) => ({
              id: deposit.id,
              amount: Number(deposit.amount),
              date: toDateKey(deposit.date),
              note: deposit.note,
            })),
          },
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
          data: { name: person.name, tone: person.tone },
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
          data: {
            personId: settlement.personId,
            direction: settlement.direction,
            amount: Number(settlement.amount),
            date: toDateKey(settlement.date),
            note: settlement.note,
            accountId: settlement.accountId,
          },
        }
      : null;
  },
  ACCOUNT: async (userId, id) => {
    const account = await prisma.moneyAccount.findFirst({
      where: { id, userId },
      include: { linkedAccount: name, limitAccount: name },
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
            ["Shares limit with", account.limitAccount?.name ?? null],
            ["Statement day", account.statementDay?.toString() ?? null],
            ["Due day", account.dueDay?.toString() ?? null],
            ["Last 4 digits", account.lastFour],
            ["Bank account", account.linkedAccount?.name ?? null],
            ["Color", account.tone],
            ["Status", account.archivedAt ? "Removed" : "In use"],
          ],
          data: {
            name: account.name,
            type: account.type,
            tone: account.tone,
            lastFour: account.lastFour,
            openingBalance: Number(account.openingBalance),
            creditLimit:
              account.creditLimit === null ? null : Number(account.creditLimit),
            statementDay: account.statementDay,
            dueDay: account.dueDay,
            linkedAccountId: account.linkedAccountId,
            limitAccountId: account.limitAccountId,
            isArchived: account.archivedAt !== null,
          },
        }
      : null;
  },
  CATEGORY: async (userId, id) => {
    const category = await prisma.category.findFirst({
      where: { id, userId },
      include: { entries: { select: { id: true } } },
    });

    return category
      ? {
          title: category.name,
          fields: [
            ["Name", category.name],
            ["Type", category.type === "INCOME" ? "Income" : "Expense"],
            ["Icon", category.icon],
            ["Color", category.tone],
            ["Used by", showUsage(category.entries.length)],
          ],
          data: {
            type: category.type,
            name: category.name,
            icon: category.icon,
            tone: category.tone,
            position: category.position,
            entryIds: category.entries.map((entry) => entry.id),
          },
        }
      : null;
  },
  TAG: async (userId, id) => {
    const tag = await prisma.tag.findFirst({
      where: { id, userId },
      include: { entries: { select: { id: true } } },
    });

    return tag
      ? {
          title: `#${tag.name}`,
          fields: [
            ["Name", `#${tag.name}`],
            ["Used by", showUsage(tag.entries.length)],
          ],
          data: {
            name: tag.name,
            entryIds: tag.entries.map((entry) => entry.id),
          },
        }
      : null;
  },
};

export function takeSnapshot(userId: string, area: TrackedArea, id: string) {
  return SNAPSHOTS[area](userId, id);
}
