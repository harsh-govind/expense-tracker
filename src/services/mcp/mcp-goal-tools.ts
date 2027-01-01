import "server-only";

import { z } from "zod";

import { GOAL_LIMITS } from "@/constants/goal/goal.constants";
import { TONES } from "@/constants/icon/tone.constants";
import { todayKey } from "@/lib/date/date";
import { parseGoalDeposit, parseGoalInput } from "@/lib/goal/goal-input";
import { PICKER_ICON_NAMES } from "@/lib/icon/icon-input";
import {
  amountSchema,
  dateSchema,
  defineTool,
  idSchema,
  pick,
  referenceSchema,
  toPaise,
  toRupees,
  unwrap,
} from "@/lib/mcp/mcp-tool";
import {
  addGoalDeposit,
  getGoals,
  removeGoal,
  removeGoalDeposit,
  saveGoal,
} from "@/services/goal/goal.service";
import type { GoalView } from "@/types/goal/goal.types";

const goalSchema = z.strictObject({
  name: z.string().min(1).max(GOAL_LIMITS.name).optional(),
  target: amountSchema.optional(),
  target_on: dateSchema.nullable().optional(),
  icon: z.enum(PICKER_ICON_NAMES).optional(),
  color: z.enum(TONES).optional(),
});

function describe(goal: GoalView) {
  return {
    id: goal.id,
    name: goal.name,
    target: toRupees(goal.target),
    target_on: goal.targetOn,
    saved: toRupees(goal.saved),
    left: toRupees(goal.left),
    percent: goal.percent,
    save_per_month: goal.perMonth === null ? null : toRupees(goal.perMonth),
    deposits: goal.deposits.map(({ amount, ...deposit }) => ({
      ...deposit,
      amount: toRupees(amount),
    })),
  };
}

async function findGoal(userId: string, reference: string) {
  return pick(await getGoals(userId), reference, "goal");
}

async function writeGoal(
  userId: string,
  goal: GoalView | null,
  input: z.infer<typeof goalSchema>,
) {
  const { value } = unwrap(
    parseGoalInput({
      name: input.name ?? goal?.name,
      target: input.target ? toPaise(input.target) : goal?.target,
      targetOn:
        input.target_on === undefined ? goal?.targetOn : input.target_on,
      icon: input.icon ?? goal?.icon,
      tone: input.color ?? goal?.tone ?? "green",
    }),
  );
  const { id } = unwrap(await saveGoal(userId, goal?.id ?? null, value));
  return describe(await findGoal(userId, id));
}

export const GOAL_TOOLS = [
  defineTool({
    name: "list_goals",
    title: "List savings goals",
    description:
      "Savings goals with what's saved, what's left and how much to save each month.",
    kind: "read",
    input: z.strictObject({}),
    run: async (userId) => ({ goals: (await getGoals(userId)).map(describe) }),
  }),
  defineTool({
    name: "add_goal",
    title: "Add a savings goal",
    description: "Save towards an amount, by a date if there is one.",
    kind: "add",
    input: goalSchema.extend({
      name: z.string().min(1).max(GOAL_LIMITS.name),
      target: amountSchema,
    }),
    run: (userId, input) => writeGoal(userId, null, input),
  }),
  defineTool({
    name: "update_goal",
    title: "Edit a savings goal",
    description: "Change only the fields you send.",
    kind: "change",
    input: goalSchema.extend({ goal: referenceSchema }),
    run: async (userId, { goal, ...input }) =>
      writeGoal(userId, await findGoal(userId, goal), input),
  }),
  defineTool({
    name: "move_goal_money",
    title: "Add or take out goal money",
    description:
      "Record money put aside for a goal or taken out. It doesn't change any account balance.",
    kind: "add",
    input: z.strictObject({
      goal: referenceSchema,
      amount: amountSchema,
      direction: z.enum(["ADD", "TAKE_OUT"]).default("ADD"),
      date: dateSchema.optional().describe("Defaults to today"),
      note: z.string().max(GOAL_LIMITS.note).optional(),
    }),
    run: async (userId, input) => {
      const { id } = await findGoal(userId, input.goal);
      const amount = toPaise(input.amount);
      const { value } = unwrap(
        parseGoalDeposit({
          amount: input.direction === "ADD" ? amount : -amount,
          date: input.date ?? todayKey(),
          note: input.note,
        }),
      );
      unwrap(await addGoalDeposit(userId, id, value));
      return describe(await findGoal(userId, id));
    },
  }),
  defineTool({
    name: "delete_goal",
    title: "Delete a goal or a deposit",
    description:
      "Delete a whole goal, or only one deposit when deposit_id is given.",
    kind: "remove",
    input: z.strictObject({
      goal: referenceSchema,
      deposit_id: idSchema.optional(),
    }),
    run: async (userId, { goal, deposit_id }) => {
      const { id } = await findGoal(userId, goal);
      unwrap(
        await (deposit_id
          ? removeGoalDeposit(userId, id, deposit_id)
          : removeGoal(userId, id)),
      );
      return { deleted: deposit_id ?? id };
    },
  }),
];
