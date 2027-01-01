import { addDays, addMonths } from "@/lib/date/date";
import type { CardDates } from "@/types/account/account.types";

function onDay(month: string, day: number) {
  const last = addDays(`${addMonths(month, 1)}-01`, -1);
  const date = `${month}-${String(day).padStart(2, "0")}`;
  return date < last ? date : last;
}

function nextAfter(date: string, day: number) {
  const month = date.slice(0, 7);
  const same = onDay(month, day);
  return same > date ? same : onDay(addMonths(month, 1), day);
}

export function getCardDates(
  statementDay: number,
  dueDay: number,
  today: string,
): CardDates {
  const month = today.slice(0, 7);
  const same = onDay(month, statementDay);
  const statementOn =
    same < today ? same : onDay(addMonths(month, -1), statementDay);

  return {
    statementOn,
    dueOn: nextAfter(statementOn, dueDay),
    nextStatementOn: nextAfter(statementOn, statementDay),
  };
}
