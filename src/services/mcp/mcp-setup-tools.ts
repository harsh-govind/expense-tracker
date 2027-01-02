import "server-only";

import { z } from "zod";

import {
  ACCOUNT_NAME_LENGTH,
  ACCOUNT_TYPE_NAMES,
} from "@/constants/account/account.constants";
import {
  CATEGORY_NAME_LENGTH,
  TAG_NAME_LENGTH,
} from "@/constants/category/category.constants";
import { TONES } from "@/constants/icon/tone.constants";
import {
  PERSON_NAME_LENGTH,
  SETTLEMENT_NOTE_LENGTH,
} from "@/constants/person/person.constants";
import { parseAccountInput } from "@/lib/account/account-input";
import { parseCategoryInput } from "@/lib/category/category-input";
import { todayKey } from "@/lib/date/date";
import { parseTagName } from "@/lib/entry/entry-input";
import { PICKER_ICON_NAMES } from "@/lib/icon/icon-input";
import {
  amountSchema,
  balanceSchema,
  dateSchema,
  defineTool,
  idSchema,
  McpToolError,
  pick,
  referenceSchema,
  toPaise,
  toRupees,
  unwrap,
} from "@/lib/mcp/mcp-tool";
import {
  parsePersonInput,
  parseSettlementInput,
} from "@/lib/person/person-input";
import {
  createAccount,
  getAccounts,
  removeAccount,
  restoreAccount,
  updateAccount,
} from "@/services/account/account.service";
import {
  getCategories,
  getTags,
  removeCategory,
  removeTag,
  renameTag,
  reorderCategories,
  saveCategory,
} from "@/services/category/category.service";
import {
  createPerson,
  getPeople,
  getPersonHistory,
  removePerson,
  removeSettlement,
  saveSettlement,
  updatePerson,
} from "@/services/person/person.service";
import { sharePerson, stopSharing } from "@/services/share/share.service";

const toneSchema = z.enum(TONES);

const categoryTypeSchema = z.enum(["EXPENSE", "INCOME"]);

const daySchema = z.int().min(1).max(31);

const accountFields = {
  starting_balance: balanceSchema
    .optional()
    .describe(
      "Rupees before any entries in the app. For a credit card, the amount already due. Not for debit cards.",
    ),
  last_four: z
    .string()
    .regex(/^\d{4}$/)
    .optional(),
  credit_limit: amountSchema.optional().describe("Only for credit cards"),
  shares_limit_with: referenceSchema
    .nullable()
    .optional()
    .describe(
      "Only for credit cards: another credit card whose limit this one shares, instead of credit_limit. null gives it its own limit.",
    ),
  statement_day: daySchema
    .optional()
    .describe("Only for credit cards: the day of the month the bill closes"),
  due_day: daySchema
    .optional()
    .describe("Only for credit cards: the day of the month the bill is due"),
  bank_account: referenceSchema
    .optional()
    .describe("Only for debit cards: the bank account it spends from"),
  color: toneSchema.optional(),
};

async function findCategory(userId: string, type: string, reference: string) {
  const categories = await getCategories(userId);
  return pick(
    categories.filter((category) => category.type === type),
    reference,
    `${type.toLowerCase()} category`,
  );
}

async function findPerson(userId: string, reference: string) {
  return pick(await getPeople(userId), reference, "person");
}

export const ACCOUNT_TOOLS = [
  defineTool({
    name: "add_account",
    title: "Add an account",
    description:
      "Add a bank account, credit card, debit card, cash or wallet (also for UPI).",
    kind: "add",
    input: z.strictObject({
      name: z.string().min(1).max(ACCOUNT_NAME_LENGTH),
      type: z.enum(ACCOUNT_TYPE_NAMES),
      ...accountFields,
    }),
    run: async (userId, input) => {
      const accounts = await getAccounts(userId);
      const opening = toPaise(input.starting_balance ?? 0);
      const { value } = unwrap(
        parseAccountInput({
          name: input.name,
          type: input.type,
          tone: input.color ?? "blue",
          lastFour: input.last_four,
          openingBalance: input.type === "CREDIT_CARD" ? 0 - opening : opening,
          creditLimit: input.credit_limit ? toPaise(input.credit_limit) : null,
          statementDay: input.statement_day,
          dueDay: input.due_day,
          linkedAccountId: input.bank_account
            ? pick(accounts, input.bank_account, "account").id
            : null,
          limitAccountId: input.shares_limit_with
            ? pick(accounts, input.shares_limit_with, "account").id
            : null,
        }),
      );
      return { id: unwrap(await createAccount(userId, value)).id };
    },
  }),
  defineTool({
    name: "update_account",
    title: "Edit an account",
    description: "Change only the fields you send. The type can't change.",
    kind: "change",
    input: z.strictObject({
      account: referenceSchema,
      name: z.string().min(1).max(ACCOUNT_NAME_LENGTH).optional(),
      ...accountFields,
    }),
    run: async (userId, input) => {
      const accounts = await getAccounts(userId);
      const account = pick(accounts, input.account, "account");
      const isCredit = account.type === "CREDIT_CARD";
      const opening =
        input.starting_balance === undefined
          ? account.openingBalance
          : (isCredit ? -1 : 1) * toPaise(input.starting_balance);
      const { value } = unwrap(
        parseAccountInput({
          name: input.name ?? account.name,
          type: account.type,
          tone: input.color ?? account.tone,
          lastFour: input.last_four ?? account.lastFour,
          openingBalance: opening + 0,
          creditLimit: input.credit_limit
            ? toPaise(input.credit_limit)
            : account.creditLimit,
          statementDay: input.statement_day ?? account.statementDay,
          dueDay: input.due_day ?? account.dueDay,
          linkedAccountId: input.bank_account
            ? pick(accounts, input.bank_account, "account").id
            : account.linkedAccountId,
          limitAccountId: input.shares_limit_with
            ? pick(accounts, input.shares_limit_with, "account").id
            : input.shares_limit_with === null || input.credit_limit
              ? null
              : account.limitAccountId,
        }),
      );
      unwrap(await updateAccount(userId, account.id, value));
      return { updated: account.id };
    },
  }),
  defineTool({
    name: "remove_account",
    title: "Remove an account",
    description:
      "Remove an account. If it has entries, it is archived with them kept, and restore_account brings it back.",
    kind: "remove",
    input: z.strictObject({ account: referenceSchema }),
    run: async (userId, { account }) => {
      const { id } = pick(await getAccounts(userId), account, "account");
      unwrap(await removeAccount(userId, id));
      return { removed: id };
    },
  }),
  defineTool({
    name: "restore_account",
    title: "Restore an account",
    description: "Bring back an archived account.",
    kind: "change",
    input: z.strictObject({ account: referenceSchema }),
    run: async (userId, { account }) => {
      const { id } = pick(await getAccounts(userId), account, "account");
      unwrap(await restoreAccount(userId, id));
      return { restored: id };
    },
  }),
];

export const CATEGORY_TOOLS = [
  defineTool({
    name: "add_category",
    title: "Add a category",
    description: "Add an expense or income category with an icon and color.",
    kind: "add",
    input: z.strictObject({
      name: z.string().min(1).max(CATEGORY_NAME_LENGTH),
      type: categoryTypeSchema.default("EXPENSE"),
      icon: z.enum(PICKER_ICON_NAMES).default("other"),
      color: toneSchema.default("blue"),
    }),
    run: async (userId, { color, ...input }) => {
      const { value } = unwrap(parseCategoryInput({ ...input, tone: color }));
      return { id: unwrap(await saveCategory(userId, null, value)).id };
    },
  }),
  defineTool({
    name: "update_category",
    title: "Edit a category",
    description: "Rename a category or change its icon or color.",
    kind: "change",
    input: z.strictObject({
      category: referenceSchema,
      type: categoryTypeSchema
        .default("EXPENSE")
        .describe("Which list it is in. It can't be moved to the other one."),
      name: z.string().min(1).max(CATEGORY_NAME_LENGTH).optional(),
      icon: z.enum(PICKER_ICON_NAMES).optional(),
      color: toneSchema.optional(),
    }),
    run: async (userId, input) => {
      const category = await findCategory(userId, input.type, input.category);
      const { value } = unwrap(
        parseCategoryInput({
          type: category.type,
          name: input.name ?? category.name,
          icon: input.icon ?? category.icon,
          tone: input.color ?? category.tone,
        }),
      );
      return {
        updated: unwrap(await saveCategory(userId, category.id, value)).id,
      };
    },
  }),
  defineTool({
    name: "reorder_categories",
    title: "Reorder categories",
    description:
      "Put categories in the order you give. Any you leave out follow in their current order.",
    kind: "change",
    input: z.strictObject({
      type: categoryTypeSchema.default("EXPENSE"),
      categories: z.array(referenceSchema).min(1).max(200),
    }),
    run: async (userId, input) => {
      const categories = (await getCategories(userId)).filter(
        ({ type }) => type === input.type,
      );
      const first = input.categories.map((reference) =>
        pick(categories, reference, "category"),
      );
      const order = [...new Set([...first, ...categories])];
      await reorderCategories(
        userId,
        order.map(({ id }) => id),
      );
      return { order: order.map(({ name }) => name) };
    },
  }),
  defineTool({
    name: "delete_category",
    title: "Delete a category",
    description: "Delete a category. Its entries stay, without a category.",
    kind: "remove",
    input: z.strictObject({
      category: referenceSchema,
      type: categoryTypeSchema.default("EXPENSE"),
    }),
    run: async (userId, input) => {
      const { id } = await findCategory(userId, input.type, input.category);
      unwrap(await removeCategory(userId, id));
      return { deleted: id };
    },
  }),
  defineTool({
    name: "rename_tag",
    title: "Rename or merge a tag",
    description:
      "Rename a tag everywhere. If the new name is already a tag, the two become one.",
    kind: "change",
    input: z.strictObject({
      tag: referenceSchema,
      name: z.string().min(1).max(TAG_NAME_LENGTH),
    }),
    run: async (userId, { tag, name }) => {
      const { id } = pick(await getTags(userId), tag.replace(/^#/, ""), "tag");
      unwrap(await renameTag(userId, id, parseTagName(name)));
      return { renamed: tag, name: parseTagName(name) };
    },
  }),
  defineTool({
    name: "delete_tag",
    title: "Delete a tag",
    description: "Remove a tag from every entry. The entries stay.",
    kind: "remove",
    input: z.strictObject({ tag: referenceSchema }),
    run: async (userId, { tag }) => {
      const { id } = pick(await getTags(userId), tag.replace(/^#/, ""), "tag");
      unwrap(await removeTag(userId, id));
      return { deleted: id };
    },
  }),
];

export const PERSON_TOOLS = [
  defineTool({
    name: "get_person",
    title: "Get a person's history",
    description:
      "What's shared with someone and how it adds up. A positive balance or change means they owe the signed-in person. Refunds of split expenses are included.",
    kind: "read",
    input: z.strictObject({ person: referenceSchema }),
    run: async (userId, { person }) => {
      const found = await findPerson(userId, person);
      const history = await getPersonHistory(userId, found.id);
      return {
        id: found.id,
        name: found.name,
        balance: toRupees(found.balance),
        history: history.map((item) => ({
          ...item,
          change: toRupees(item.change),
        })),
      };
    },
  }),
  defineTool({
    name: "add_person",
    title: "Add a person",
    description:
      "Add someone to split expenses with. They don't need an account.",
    kind: "add",
    input: z.strictObject({
      name: z.string().min(1).max(PERSON_NAME_LENGTH),
      color: toneSchema.default("violet"),
    }),
    run: async (userId, { name, color }) => {
      const { value } = unwrap(parsePersonInput({ name, tone: color }));
      return { id: unwrap(await createPerson(userId, value)).person.id };
    },
  }),
  defineTool({
    name: "update_person",
    title: "Edit a person",
    description: "Rename someone or change their color.",
    kind: "change",
    input: z.strictObject({
      person: referenceSchema,
      name: z.string().min(1).max(PERSON_NAME_LENGTH).optional(),
      color: toneSchema.optional(),
    }),
    run: async (userId, input) => {
      const person = await findPerson(userId, input.person);
      const { value } = unwrap(
        parsePersonInput({
          name: input.name ?? person.name,
          tone: input.color ?? person.tone,
        }),
      );
      unwrap(await updatePerson(userId, person.id, value));
      return { updated: person.id };
    },
  }),
  defineTool({
    name: "remove_person",
    title: "Remove a person",
    description: "Remove someone who has no shared entries or settlements.",
    kind: "remove",
    input: z.strictObject({ person: referenceSchema }),
    run: async (userId, { person }) => {
      const { id } = await findPerson(userId, person);
      unwrap(await removePerson(userId, id));
      return { removed: id };
    },
  }),
  defineTool({
    name: "settle_up",
    title: "Settle up",
    description:
      "Record money paid between the signed-in person and someone else to clear what's owed.",
    kind: "add",
    input: z.strictObject({
      person: referenceSchema,
      amount: amountSchema,
      direction: z.enum(["THEY_PAID_ME", "I_PAID_THEM"]),
      date: dateSchema.optional().describe("Defaults to today"),
      account: referenceSchema
        .optional()
        .describe(
          "The account the money moved through. Leave out to change none.",
        ),
      note: z.string().max(SETTLEMENT_NOTE_LENGTH).optional(),
    }),
    run: async (userId, input) => {
      const [person, accounts] = await Promise.all([
        findPerson(userId, input.person),
        getAccounts(userId),
      ]);
      const { value } = unwrap(
        parseSettlementInput({
          personId: person.id,
          amount: toPaise(input.amount),
          direction: input.direction === "I_PAID_THEM" ? "PAID" : "RECEIVED",
          date: input.date ?? todayKey(),
          note: input.note,
          accountId: input.account
            ? pick(accounts, input.account, "account").id
            : null,
        }),
      );
      const { id } = unwrap(await saveSettlement(userId, null, value));
      const { balance } = await findPerson(userId, person.id);
      return { id, balance: toRupees(balance) };
    },
  }),
  defineTool({
    name: "update_settlement",
    title: "Edit a settlement",
    description:
      "Change only the fields you send. The id is in get_person's history.",
    kind: "change",
    input: z.strictObject({
      person: referenceSchema,
      id: idSchema,
      amount: amountSchema.optional(),
      direction: z.enum(["THEY_PAID_ME", "I_PAID_THEM"]).optional(),
      date: dateSchema.optional(),
      account: referenceSchema.nullable().optional(),
      note: z.string().max(SETTLEMENT_NOTE_LENGTH).optional(),
    }),
    run: async (userId, input) => {
      const [person, accounts] = await Promise.all([
        findPerson(userId, input.person),
        getAccounts(userId),
      ]);
      const item = (await getPersonHistory(userId, person.id)).find(
        ({ id }) => id === input.id,
      );

      if (!item?.settlement) {
        throw new McpToolError("That settlement no longer exists.");
      }

      const { settlement } = item;
      const { value } = unwrap(
        parseSettlementInput({
          personId: person.id,
          amount: input.amount ? toPaise(input.amount) : settlement.amount,
          direction: input.direction
            ? input.direction === "I_PAID_THEM"
              ? "PAID"
              : "RECEIVED"
            : settlement.direction,
          date: input.date ?? item.date,
          note: input.note ?? settlement.note,
          accountId: input.account
            ? pick(accounts, input.account, "account").id
            : input.account === null
              ? null
              : settlement.accountId,
        }),
      );
      unwrap(await saveSettlement(userId, item.id, value));
      const { balance } = await findPerson(userId, person.id);
      return { updated: item.id, balance: toRupees(balance) };
    },
  }),
  defineTool({
    name: "share_balance",
    title: "Share a balance",
    description:
      "Create or stop a public link that shows someone what's owed and why. Anyone with the link can open it, so confirm first.",
    kind: "change",
    input: z.strictObject({
      person: referenceSchema,
      action: z.enum(["CREATE", "STOP"]).default("CREATE"),
    }),
    run: async (userId, { person, action }) => {
      const { id } = await findPerson(userId, person);

      if (action === "STOP") {
        unwrap(await stopSharing(userId, id));
        return { url: null };
      }

      return { url: unwrap(await sharePerson(userId, id)).url };
    },
  }),
  defineTool({
    name: "delete_settlement",
    title: "Delete a settlement",
    description: "Delete a settlement. Its id is in get_person's history.",
    kind: "remove",
    input: z.strictObject({ id: idSchema }),
    run: async (userId, { id }) => {
      unwrap(await removeSettlement(userId, id));
      return { deleted: id };
    },
  }),
];
