export const HISTORY_ACTIONS = {
  CREATE: { label: "Added", verb: "Added" },
  UPDATE: { label: "Edited", verb: "Edited" },
  DELETE: { label: "Deleted", verb: "Deleted" },
  RESTORE: { label: "Restored", verb: "Restored" },
  ACCESS: { label: "Sign-ins and access", verb: "" },
} as const;

export const HISTORY_AREAS = {
  ENTRY: { label: "Entries", noun: "entry" },
  BUDGET: { label: "Budgets", noun: "budget" },
  RECURRING: { label: "Recurring", noun: "recurring entry" },
  GOAL: { label: "Goals", noun: "goal" },
  PERSON: { label: "People", noun: "person" },
  SETTLEMENT: { label: "Settlements", noun: "settlement" },
  ACCOUNT: { label: "Accounts", noun: "account" },
  CATEGORY: { label: "Categories", noun: "category" },
  IMPORT: { label: "Imports", noun: "import" },
  TAG: { label: "Tags", noun: "tag" },
  ACCESS: { label: "Sign-ins and access", noun: "" },
} as const;

export const HISTORY_SOURCES = [
  { value: "app", label: "This app" },
  { value: "connected", label: "Connected apps" },
] as const;

export const HISTORY_APP_SOURCE = "App";

export const HISTORY_WEEKS = 53;

export const HISTORY_LEVELS = 4;

export const HISTORY_PAGE_SIZE = 50;

export const HISTORY_MAX_RESULTS = 2000;
