import { z } from "zod";

import { TIME_PATTERN } from "@/lib/date/date";
import { MAX_AMOUNT } from "@/lib/money/money";

const id = z.string().min(1).max(64);

const text = (length: number) => z.string().max(length);

const amount = z.int().min(-MAX_AMOUNT).max(MAX_AMOUNT);

const positive = z.int().min(0).max(MAX_AMOUNT);

const date = z.iso.datetime().transform((value) => new Date(value));

const names = z.array(z.object({ name: text(100) })).default([]);

const day = z.int().min(1).max(31).nullish();

const entryType = z.enum(["EXPENSE", "INCOME", "TRANSFER"]);

const splitMode = z.enum(["EQUAL", "PERCENT", "EXACT"]);

const period = z.enum(["WEEKLY", "MONTHLY", "QUARTERLY", "YEARLY", "ONCE"]);

export const backupSchema = z.object({
  accounts: z
    .array(
      z.object({
        id,
        name: text(100),
        type: z.enum(["BANK", "CREDIT_CARD", "DEBIT_CARD", "CASH", "WALLET"]),
        tone: text(20),
        lastFour: text(4).nullable(),
        openingBalance: amount,
        creditLimit: positive.nullable(),
        statementDay: day,
        dueDay: day,
        linkedAccountId: id.nullable(),
        limitAccountId: id.nullish(),
        archivedAt: date.nullable(),
      }),
    )
    .max(500),
  categories: z
    .array(
      z.object({
        id,
        type: z.enum(["EXPENSE", "INCOME"]),
        name: text(100),
        icon: text(30),
        tone: text(20),
        position: z.int(),
      }),
    )
    .max(1000),
  tags: z.array(z.object({ id, name: text(100) })).max(5000),
  people: z.array(z.object({ id, name: text(100), tone: text(20) })).max(5000),
  entries: z
    .array(
      z.object({
        id,
        type: entryType,
        title: text(200),
        description: text(5000),
        amount: positive,
        myShare: positive,
        isRecord: z.boolean().default(false),
        date,
        time: z.string().regex(TIME_PATTERN).nullish(),
        accountId: id.nullable(),
        toAccountId: id.nullable(),
        categoryId: id.nullable(),
        paidById: id.nullable(),
        splitMode: splitMode.nullable(),
        recurringId: id.nullish(),
        recurringOn: date.nullish(),
        refundOfId: id.nullish(),
        createdAt: date,
        tags: names,
        shares: z
          .array(
            z.object({
              personId: id.nullable(),
              amount: positive,
              percent: z.int().min(0).max(10_000).nullable(),
            }),
          )
          .max(100)
          .default([]),
      }),
    )
    .max(100_000),
  settlements: z
    .array(
      z.object({
        id,
        personId: id,
        direction: z.enum(["RECEIVED", "PAID"]),
        amount: positive,
        date,
        note: text(1000),
        accountId: id.nullable(),
      }),
    )
    .max(20_000),
  budgets: z
    .array(
      z.object({
        id,
        name: text(100),
        period,
        startsOn: date,
        endsOn: date.nullable(),
        rollsOver: z.boolean(),
        alertAt: z.int().min(1).max(100).nullable(),
        pausedAt: date.nullable(),
        limits: z
          .array(z.object({ startsOn: date, amount: positive }))
          .min(1)
          .max(1000),
        categories: names,
        tags: names,
        accounts: names,
      }),
    )
    .max(1000),
  recurring: z
    .array(
      z.object({
        id,
        title: text(200),
        template: z.looseObject({
          accountId: id.nullish(),
          toAccountId: id.nullish(),
          categoryId: id.nullish(),
          paidById: id.nullish(),
          participants: z
            .array(
              z.object({ personId: id.nullable(), value: z.number().min(0) }),
            )
            .max(100)
            .default([]),
        }),
        period,
        startsOn: date,
        endsOn: date.nullable(),
        nextOn: date.nullable(),
        isAutomatic: z.boolean(),
        remindDays: z.int().min(0).max(31).nullable(),
        pausedAt: date.nullable(),
      }),
    )
    .max(2000)
    .default([]),
  goals: z
    .array(
      z.object({
        id,
        name: text(100),
        icon: text(30),
        tone: text(20),
        target: positive,
        targetOn: date.nullable(),
        deposits: z
          .array(z.object({ id, amount, date, note: text(1000) }))
          .max(5000),
      }),
    )
    .max(1000)
    .default([]),
});

export type Backup = z.infer<typeof backupSchema>;
