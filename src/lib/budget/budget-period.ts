import { BUDGET_PERIOD_MONTHS } from "@/constants/budget/budget.constants";
import { addDays, addMonths, formatDate, fromDateKey } from "@/lib/date/date";
import type {
  BudgetPeriodName,
  BudgetRange,
  BudgetSchedule,
  BudgetState,
} from "@/types/budget/budget.types";

const DAY_MS = 86_400_000;

export function getDefaultStart(period: BudgetPeriodName, today: string) {
  if (period === "WEEKLY" || period === "ONCE") {
    return today;
  }

  return period === "YEARLY"
    ? `${today.slice(0, 4)}-01-01`
    : `${today.slice(0, 7)}-01`;
}

export function countDays(start: string, end: string) {
  return Math.round(
    (fromDateKey(end).getTime() - fromDateKey(start).getTime()) / DAY_MS,
  );
}

function shiftMonths(date: string, months: number) {
  const month = addMonths(date.slice(0, 7), months);
  const lastDay = addDays(`${addMonths(month, 1)}-01`, -1);
  const sameDay = `${month}-${date.slice(8)}`;
  return sameDay < lastDay ? sameDay : lastDay;
}

function getStart({ period, startsOn }: BudgetSchedule, index: number) {
  if (period === "ONCE") {
    return startsOn;
  }

  return period === "WEEKLY"
    ? addDays(startsOn, index * 7)
    : shiftMonths(startsOn, index * BUDGET_PERIOD_MONTHS[period]);
}

function findIndex(schedule: BudgetSchedule, date: string) {
  const { period, startsOn } = schedule;

  if (period === "ONCE" || date <= startsOn) {
    return 0;
  }

  if (period === "WEEKLY") {
    return Math.floor(countDays(startsOn, date) / 7);
  }

  const months =
    (Number(date.slice(0, 4)) - Number(startsOn.slice(0, 4))) * 12 +
    Number(date.slice(5, 7)) -
    Number(startsOn.slice(5, 7));
  const index = Math.floor(months / BUDGET_PERIOD_MONTHS[period]);
  return getStart(schedule, index) > date ? index - 1 : index;
}

export function getBudgetState(
  { startsOn, endsOn }: BudgetSchedule,
  today: string,
): BudgetState {
  if (today < startsOn) {
    return "upcoming";
  }

  return endsOn && today > endsOn ? "ended" : "active";
}

export function getCurrentIndex(schedule: BudgetSchedule, today: string) {
  const { endsOn } = schedule;
  return findIndex(schedule, endsOn && endsOn < today ? endsOn : today);
}

export function getBudgetRange(
  schedule: BudgetSchedule,
  index: number,
): BudgetRange {
  const start = getStart(schedule, index);
  const limit = schedule.endsOn ? addDays(schedule.endsOn, 1) : null;
  const next =
    schedule.period === "ONCE"
      ? (limit ?? addDays(start, 1))
      : getStart(schedule, index + 1);

  return { index, start, end: limit && limit < next ? limit : next };
}

export function formatBudgetRange(
  { period }: BudgetSchedule,
  { start, end }: BudgetRange,
) {
  const last = addDays(end, -1);

  if (
    period === "MONTHLY" &&
    start.endsWith("-01") &&
    end === `${addMonths(start.slice(0, 7), 1)}-01`
  ) {
    return formatDate(start, { month: "long", year: "numeric" });
  }

  if (
    period === "YEARLY" &&
    start.endsWith("-01-01") &&
    last.endsWith("-12-31")
  ) {
    return start.slice(0, 4);
  }

  const isSameYear = start.slice(0, 4) === last.slice(0, 4);
  const from = formatDate(start, {
    day: "numeric",
    month: "short",
    year: isSameYear ? undefined : "numeric",
  });
  const to = formatDate(last, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return start === last ? to : `${from} – ${to}`;
}
