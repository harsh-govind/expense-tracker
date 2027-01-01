import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/database/prisma";
import { fromDateKey, toDateKey, todayKey } from "@/lib/date/date";
import { getMonthlyNeed } from "@/lib/goal/goal-progress";
import { parseIcon, parseTone } from "@/lib/icon/icon-input";
import { track } from "@/services/history/history-recorder";
import type { ActionResult, SaveResult } from "@/types/action/action.types";
import type {
  GoalDepositInput,
  GoalInput,
  GoalView,
} from "@/types/goal/goal.types";

const MISSING_GOAL = "That goal no longer exists.";

const GOAL_INCLUDE = {
  deposits: { orderBy: [{ date: "desc" }, { id: "desc" }] },
} satisfies Prisma.GoalInclude;

function toGoalView(
  goal: Prisma.GoalGetPayload<{ include: typeof GOAL_INCLUDE }>,
): GoalView {
  const target = Number(goal.target);
  const targetOn = goal.targetOn ? toDateKey(goal.targetOn) : null;
  const saved = goal.deposits.reduce(
    (total, { amount }) => total + Number(amount),
    0,
  );
  const left = Math.max(0, target - saved);

  return {
    id: goal.id,
    name: goal.name,
    icon: parseIcon(goal.icon) ?? "travel",
    tone: parseTone(goal.tone),
    target,
    targetOn,
    saved,
    left,
    percent: Math.max(0, Math.floor((saved / target) * 100)),
    perMonth: getMonthlyNeed(left, targetOn, todayKey()),
    deposits: goal.deposits.map(({ id, amount, date, note }) => ({
      id,
      amount: Number(amount),
      date: toDateKey(date),
      note,
    })),
  };
}

export async function getGoals(userId: string) {
  const goals = await prisma.goal.findMany({
    where: { userId },
    include: GOAL_INCLUDE,
    orderBy: { id: "asc" },
  });
  return goals.map(toGoalView);
}

export async function getGoal(userId: string, id: string) {
  const goal = await prisma.goal.findFirst({
    where: { id, userId },
    include: GOAL_INCLUDE,
  });
  return goal ? toGoalView(goal) : null;
}

export function saveGoal(
  userId: string,
  id: string | null,
  input: GoalInput,
): Promise<SaveResult> {
  return track(userId, "GOAL", id, async () => {
    const data = {
      ...input,
      targetOn: input.targetOn ? fromDateKey(input.targetOn) : null,
    };

    if (!id) {
      const goal = await prisma.goal.create({
        data: { ...data, userId },
        select: { id: true },
      });
      return { ok: true, id: goal.id };
    }

    const { count } = await prisma.goal.updateMany({
      where: { id, userId },
      data,
    });
    return count ? { ok: true, id } : { ok: false, error: MISSING_GOAL };
  });
}

export function addGoalDeposit(
  userId: string,
  goalId: string,
  { date, ...input }: GoalDepositInput,
): Promise<ActionResult> {
  return track(userId, "GOAL", goalId, async () => {
    const goal = await getGoal(userId, goalId);

    if (!goal) {
      return { ok: false, error: MISSING_GOAL };
    }

    if (goal.saved + input.amount < 0) {
      return { ok: false, error: "That's more than you've saved." };
    }

    await prisma.goalDeposit.create({
      data: { ...input, goalId, date: fromDateKey(date) },
    });
    return { ok: true };
  });
}

export function removeGoalDeposit(
  userId: string,
  goalId: string,
  depositId: string,
): Promise<ActionResult> {
  return track(userId, "GOAL", goalId, async () => {
    const { count } = await prisma.goalDeposit.deleteMany({
      where: { id: depositId, goal: { id: goalId, userId } },
    });
    return count
      ? { ok: true }
      : { ok: false, error: "That was already deleted." };
  });
}

export function removeGoal(userId: string, id: string): Promise<ActionResult> {
  return track(userId, "GOAL", id, async () => {
    const { count } = await prisma.goal.deleteMany({ where: { id, userId } });
    return count ? { ok: true } : { ok: false, error: MISSING_GOAL };
  });
}
