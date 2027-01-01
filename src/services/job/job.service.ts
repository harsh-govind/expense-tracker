import "server-only";

import { APP_ROUTES, APP_TIMEZONE } from "@/constants/app/app.constants";
import {
  CARD_REMINDER_DAYS,
  REMINDER_HOUR,
} from "@/constants/notification/notification.constants";
import { countDays } from "@/lib/budget/budget-period";
import { prisma } from "@/lib/database/prisma";
import { addDays, fromDateKey, toDateKey, todayKey } from "@/lib/date/date";
import { formatMoney } from "@/lib/money/money";
import { getCardCycles } from "@/services/account/card.service";
import { notify } from "@/services/notification/notification.service";
import { canStoreAttachments } from "@/services/attachment/attachment-storage";
import { purgeAttachments } from "@/services/attachment/attachment.service";
import { addDueEntries } from "@/services/recurring/recurring.service";
import type { RecurringTemplate } from "@/types/recurring/recurring.types";

const LONGEST_REMINDER = 7;

const hourFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: APP_TIMEZONE,
  hour: "2-digit",
  hourCycle: "h23",
});

function showWhen(days: number) {
  return days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
}

async function runEach<Item>(
  name: string,
  items: Item[],
  run: (item: Item) => Promise<unknown>,
) {
  for (const item of items) {
    try {
      await run(item);
    } catch (error) {
      console.error(`Job ${name} failed`, error);
    }
  }
}

async function addDue(today: string) {
  const rows = await prisma.recurring.findMany({
    where: {
      isAutomatic: true,
      pausedAt: null,
      nextOn: { lte: fromDateKey(today) },
    },
  });
  await runEach("recurring", rows, (row) => addDueEntries(row, today));
}

async function remindBills(today: string) {
  const rows = await prisma.recurring.findMany({
    where: {
      pausedAt: null,
      nextOn: { lte: fromDateKey(addDays(today, LONGEST_REMINDER)) },
      OR: [{ isAutomatic: false }, { remindDays: { not: null } }],
    },
  });

  await runEach("reminders", rows, async (row) => {
    const date = toDateKey(row.nextOn!);
    const days = Math.max(countDays(today, date), 0);
    const isDue = !row.isAutomatic && date <= today;

    if (!isDue && (row.remindDays === null || days > row.remindDays)) {
      return;
    }

    const { amount } = row.template as unknown as RecurringTemplate;
    await notify(row.userId, {
      kind: "BILL",
      key: `recurring:${row.id}:${date}:${isDue ? "due" : "soon"}`,
      title: `${row.title} is due ${showWhen(days)}`,
      body: `${formatMoney(amount)}${isDue ? ". Open to add it." : ""}`,
      href: APP_ROUTES.recurring,
    });
  });
}

async function remindCards(today: string) {
  const users = await prisma.moneyAccount.findMany({
    where: {
      type: "CREDIT_CARD",
      archivedAt: null,
      statementDay: { not: null },
    },
    distinct: ["userId"],
    select: { userId: true },
  });

  await runEach("cards", users, async ({ userId }) => {
    for (const cycle of await getCardCycles(userId, today)) {
      const days = countDays(today, cycle.dueOn);

      if (!cycle.remaining || days < 0 || days > CARD_REMINDER_DAYS) {
        continue;
      }

      await notify(userId, {
        kind: "CARD",
        key: `card:${cycle.accountId}:${cycle.dueOn}:${days === 0 ? "due" : "soon"}`,
        title: `${cycle.name} bill is due ${showWhen(days)}`,
        body: `${formatMoney(cycle.remaining)} left to pay`,
        href: APP_ROUTES.accounts,
      });
    }
  });
}

export async function runJobs() {
  const today = todayKey();
  await addDue(today);

  if (canStoreAttachments) {
    await purgeAttachments(today).catch((error) =>
      console.error("Job attachments failed", error),
    );
  }

  if (Number(hourFormat.format(new Date())) >= REMINDER_HOUR) {
    await remindBills(today);
    await remindCards(today);
  }
}
