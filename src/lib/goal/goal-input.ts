import { GOAL_LIMITS } from "@/constants/goal/goal.constants";
import { parseDateKey } from "@/lib/date/date";
import { parseIcon, parseTone } from "@/lib/icon/icon-input";
import { parseAmount, parseText, toFields } from "@/lib/input/input";
import { MAX_AMOUNT } from "@/lib/money/money";
import type { ParseResult } from "@/types/action/action.types";
import type { GoalDepositInput, GoalInput } from "@/types/goal/goal.types";

export function parseGoalInput(input: unknown): ParseResult<GoalInput> {
  const fields = toFields(input);
  const name = parseText(fields.name, GOAL_LIMITS.name);
  const target = parseAmount(fields.target);

  if (!name || !target) {
    return { ok: false, error: "Enter a name and an amount." };
  }

  return {
    ok: true,
    value: {
      name,
      target,
      icon: parseIcon(fields.icon) ?? "travel",
      tone: parseTone(fields.tone),
      targetOn: parseDateKey(fields.targetOn),
    },
  };
}

export function parseGoalDeposit(
  input: unknown,
): ParseResult<GoalDepositInput> {
  const fields = toFields(input);
  const date = parseDateKey(fields.date);
  const amount = Number(fields.amount);

  if (
    !date ||
    !Number.isSafeInteger(amount) ||
    !amount ||
    Math.abs(amount) > MAX_AMOUNT
  ) {
    return { ok: false, error: "Enter an amount and a date." };
  }

  return {
    ok: true,
    value: { amount, date, note: parseText(fields.note, GOAL_LIMITS.note) },
  };
}
