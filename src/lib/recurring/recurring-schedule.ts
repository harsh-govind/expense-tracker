import { getBudgetRange, getCurrentIndex } from "@/lib/budget/budget-period";
import type { RecurringSchedule } from "@/types/recurring/recurring.types";

function getDate(
  { period, startsOn, endsOn }: RecurringSchedule,
  index: number,
) {
  const { start } = getBudgetRange({ period, startsOn, endsOn: null }, index);
  return endsOn && start > endsOn ? null : start;
}

export function getOccurrenceFrom(schedule: RecurringSchedule, date: string) {
  if (date <= schedule.startsOn) {
    return getDate(schedule, 0);
  }

  const index = getCurrentIndex({ ...schedule, endsOn: null }, date);
  const current = getDate(schedule, index);
  return current === date ? current : getDate(schedule, index + 1);
}

export function getOccurrenceAfter(schedule: RecurringSchedule, date: string) {
  return date < schedule.startsOn
    ? getDate(schedule, 0)
    : getDate(
        schedule,
        getCurrentIndex({ ...schedule, endsOn: null }, date) + 1,
      );
}
