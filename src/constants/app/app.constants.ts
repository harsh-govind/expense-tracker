export const APP_NAME = "Expense Tracker";

export const APP_SHORT_NAME = "Expenses";

export const APP_DESCRIPTION =
  "Track spending, split it with people and see where it goes.";

export const APP_TIMEZONE = "Asia/Kolkata";

export const APP_UTC_OFFSET = "+05:30";

export const APP_LOCALE = "en-IN";

export const APP_CURRENCY = "INR";

export const APP_CURRENCY_SYMBOL = "₹";

export const APP_COLORS = {
  light: "#fafaf9",
  dark: "#111110",
  ink: "#1c1b1a",
} as const;

export const APP_ROUTES = {
  home: "/",
  activity: "/activity",
  add: "/add",
  analytics: "/analytics",
  people: "/people",
  budgets: "/budgets",
  recurring: "/recurring",
  goals: "/goals",
  notifications: "/notifications",
  accounts: "/accounts",
  settings: "/settings",
  notificationSettings: "/settings/notifications",
  connections: "/settings/connections",
  data: "/settings/data",
  history: "/history",
  categories: "/categories",
  offline: "/offline",
  entryOptions: "/api/entries/options",
  syncEntries: "/api/entries/sync",
} as const;

export const APP_ICON_SIZES = [32, 192, 512] as const;

export const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

export const SERVICE_WORKER_HEADERS = [
  { key: "Content-Type", value: "application/javascript; charset=utf-8" },
  { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
];
