import {
  APP_LOCALE,
  APP_TIMEZONE,
  APP_UTC_OFFSET,
} from "@/constants/app/app.constants";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const keyFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const clockFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: APP_TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
});

const momentFormat = new Intl.DateTimeFormat(APP_LOCALE, {
  timeZone: APP_TIMEZONE,
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

const timeFormat = new Intl.DateTimeFormat(APP_LOCALE, {
  timeZone: APP_TIMEZONE,
  hour: "numeric",
  minute: "2-digit",
});

export function toLocalDateKey(date: Date) {
  return keyFormat.format(date);
}

export function todayKey() {
  return toLocalDateKey(new Date());
}

export function startOfLocalDay(key: string) {
  return new Date(`${key}T00:00:00.000${APP_UTC_OFFSET}`);
}

export function formatTime(time: string) {
  return timeFormat.format(new Date(time));
}

export function currentTime() {
  return clockFormat.format(new Date());
}

export function parseTime(value: unknown) {
  return typeof value === "string" && TIME_PATTERN.test(value) ? value : null;
}

export function formatClock(time: string) {
  return formatTime(`2000-01-01T${time}:00${APP_UTC_OFFSET}`);
}

export function toDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function fromDateKey(key: string) {
  return new Date(`${key}T00:00:00.000Z`);
}

export function toCalendarDate(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function fromCalendarDate(date: Date) {
  return toDateKey(
    new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())),
  );
}

export function parseDateKey(value: unknown) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) {
    return null;
  }

  const date = fromDateKey(value);
  return !Number.isNaN(date.getTime()) && toDateKey(date) === value
    ? value
    : null;
}

export function addDays(key: string, days: number) {
  const date = fromDateKey(key);
  date.setUTCDate(date.getUTCDate() + days);
  return toDateKey(date);
}

export function addMonths(monthKey: string, months: number) {
  const date = fromDateKey(`${monthKey}-01`);
  date.setUTCMonth(date.getUTCMonth() + months);
  return toDateKey(date).slice(0, 7);
}

export function formatDate(key: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(APP_LOCALE, {
    ...options,
    timeZone: "UTC",
  }).format(fromDateKey(key));
}

export function formatUpcoming(key: string, today: string) {
  return key === addDays(today, 1) ? "Tomorrow" : formatDay(key, today);
}

export function formatMoment(time: string) {
  return momentFormat.format(new Date(time));
}

export function formatDay(key: string, today: string) {
  if (key === today) {
    return "Today";
  }

  if (key === addDays(today, -1)) {
    return "Yesterday";
  }

  return formatDate(key, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: key.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
  });
}
