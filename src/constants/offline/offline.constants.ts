export const OFFLINE_DATABASE = "expense-tracker";

export const OFFLINE_STORES = {
  options: "options",
  waiting: "waiting",
} as const;

export const OFFLINE_EVENT = "offline-entries";

export const SYNC_LIMIT = 50;

export const OPTIONS_MAX_AGE_MS = 5 * 60_000;
