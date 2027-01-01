import {
  BUDGET_ALERTS,
  BUDGET_LIMITS,
  BUDGET_PERIODS,
} from "@/constants/budget/budget.constants";
import { parseDateKey, todayKey } from "@/lib/date/date";
import { parseTags } from "@/lib/entry/entry-input";
import { parseAmount, parseId, parseText, toFields } from "@/lib/input/input";
import type { ParseResult } from "@/types/action/action.types";
import type { BudgetInput } from "@/types/budget/budget.types";

function parseIds(value: unknown) {
  return Array.isArray(value)
    ? [
        ...new Set(
          value
            .slice(0, BUDGET_LIMITS.choices)
            .map(parseId)
            .filter((id) => id !== null),
        ),
      ]
    : [];
}

function isNearToday(date: string) {
  const year = Number(todayKey().slice(0, 4));
  const value = Number(date.slice(0, 4));
  return (
    value >= year - BUDGET_LIMITS.yearsBack &&
    value <= year + BUDGET_LIMITS.yearsAhead
  );
}

export function parseBudgetInput(input: unknown): ParseResult<BudgetInput> {
  const fields = toFields(input);
  const amount = parseAmount(fields.amount);
  const period = BUDGET_PERIODS.find(
    ({ value }) => value === fields.period,
  )?.value;
  const startsOn = parseDateKey(fields.startsOn);
  const endsOn = parseDateKey(fields.endsOn);

  if (!amount) {
    return { ok: false, error: "Enter an amount." };
  }

  if (!period || !startsOn || !isNearToday(startsOn)) {
    return { ok: false, error: "Pick a start date closer to today." };
  }

  if (period === "ONCE" && !endsOn) {
    return { ok: false, error: "Pick an end date." };
  }

  if (endsOn && (endsOn < startsOn || !isNearToday(endsOn))) {
    return { ok: false, error: "Pick an end date after the start date." };
  }

  return {
    ok: true,
    value: {
      amount,
      period,
      startsOn,
      endsOn,
      name: parseText(fields.name, BUDGET_LIMITS.name),
      rollsOver: period !== "ONCE" && fields.rollsOver === true,
      alertAt: BUDGET_ALERTS.some(
        ({ value }) => value && Number(value) === fields.alertAt,
      )
        ? Number(fields.alertAt)
        : null,
      categoryIds: parseIds(fields.categoryIds),
      accountIds: parseIds(fields.accountIds),
      tags: parseTags(fields.tags),
    },
  };
}
