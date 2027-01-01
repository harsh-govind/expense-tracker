import { addMonths } from "@/lib/date/date";

export function getMonthlyNeed(
  left: number,
  targetOn: string | null,
  today: string,
) {
  if (!targetOn || left <= 0 || targetOn < today) {
    return null;
  }

  let months = 1;

  while (
    `${addMonths(today.slice(0, 7), months)}${today.slice(7)}` < targetOn
  ) {
    months += 1;
  }

  return Math.ceil(left / months / 100) * 100;
}
