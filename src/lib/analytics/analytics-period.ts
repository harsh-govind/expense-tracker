import { APP_ROUTES } from "@/constants/app/app.constants";
import { addDays, addMonths, formatDate, parseDateKey } from "@/lib/date/date";
import type { AnalyticsPeriod } from "@/types/analytics/analytics.types";

function earliest(a: string, b: string) {
  return a < b ? a : b;
}

function getMonthPeriod(month: string, today: string): AnalyticsPeriod {
  const start = `${month}-01`;
  const end = `${addMonths(month, 1)}-01`;
  const previous = addMonths(month, -1);
  const previousStart = `${previous}-01`;
  const isCurrent = month === today.slice(0, 7);
  const previousEnd = isCurrent
    ? earliest(addDays(previousStart, Number(today.slice(8))), start)
    : start;
  const name = formatDate(previousStart, { month: "short" });

  return {
    range: "month",
    value: month,
    label: formatDate(start, { month: "long", year: "numeric" }),
    start,
    end,
    previousStart,
    previousEnd,
    previousLabel: isCurrent ? `the same days in ${name}` : name,
    previousHref: `${APP_ROUTES.analytics}?month=${previous}`,
    nextHref: isCurrent
      ? null
      : `${APP_ROUTES.analytics}?month=${addMonths(month, 1)}`,
  };
}

function getYearPeriod(year: number, today: string): AnalyticsPeriod {
  const isCurrent = String(year) === today.slice(0, 4);
  const sameDay = parseDateKey(`${year - 1}${today.slice(4)}`);

  return {
    range: "year",
    value: String(year),
    label: String(year),
    start: `${year}-01-01`,
    end: `${year + 1}-01-01`,
    previousStart: `${year - 1}-01-01`,
    previousEnd: isCurrent
      ? addDays(sameDay ?? `${year - 1}-02-28`, 1)
      : `${year}-01-01`,
    previousLabel: isCurrent
      ? `the same days in ${year - 1}`
      : String(year - 1),
    previousHref: `${APP_ROUTES.analytics}?year=${year - 1}`,
    nextHref: isCurrent ? null : `${APP_ROUTES.analytics}?year=${year + 1}`,
  };
}

export function parseAnalyticsPeriod(
  params: Record<string, string | string[] | undefined>,
  today: string,
): AnalyticsPeriod {
  const currentYear = Number(today.slice(0, 4));

  if (typeof params.year === "string") {
    const year = Number(params.year);
    const isValid = Number.isInteger(year) && year >= 2000;
    return getYearPeriod(
      isValid ? Math.min(year, currentYear) : currentYear,
      today,
    );
  }

  const currentMonth = today.slice(0, 7);
  const month = String(params.month ?? "");
  const isValid = parseDateKey(`${month}-01`) && month >= "2000-01";
  return getMonthPeriod(
    isValid ? earliest(month, currentMonth) : currentMonth,
    today,
  );
}
