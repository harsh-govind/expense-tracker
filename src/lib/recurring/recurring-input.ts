import {
  RECURRING_PERIODS,
  RECURRING_REMINDERS,
} from "@/constants/recurring/recurring.constants";
import { parseDateKey } from "@/lib/date/date";
import { parseEntryInput, parseParticipants } from "@/lib/entry/entry-input";
import { toFields } from "@/lib/input/input";
import type { ParseResult } from "@/types/action/action.types";
import type { RecurringInput } from "@/types/recurring/recurring.types";

export function parseRecurringInput(
  input: unknown,
): ParseResult<RecurringInput> {
  const fields = toFields(input);
  const period = RECURRING_PERIODS.find(
    ({ value }) => value === fields.period,
  )?.value;
  const endsOn = parseDateKey(fields.endsOn);
  const entry = parseEntryInput({
    ...fields,
    date: fields.startsOn,
    time: null,
    refundOfId: null,
  });

  if (!entry.ok) {
    return entry;
  }

  if (!period) {
    return { ok: false, error: "Pick how often it repeats." };
  }

  const { date, shares, ...template } = entry.value;

  if (endsOn && endsOn < date) {
    return { ok: false, error: "Pick an end date after the start date." };
  }

  return {
    ok: true,
    value: {
      period,
      endsOn,
      startsOn: date,
      isAutomatic: fields.isAutomatic !== false,
      remindDays: RECURRING_REMINDERS.some(
        ({ value }) => value && Number(value) === fields.remindDays,
      )
        ? Number(fields.remindDays)
        : null,
      template: {
        ...template,
        participants: shares.length
          ? parseParticipants(fields.participants)
          : [],
      },
    },
  };
}
