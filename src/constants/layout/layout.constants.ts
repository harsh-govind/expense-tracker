import { APP_ROUTES } from "@/constants/app/app.constants";
import type { NavItem } from "@/types/layout/layout.types";

export const TAB_ITEMS: NavItem[] = [
  { label: "Home", href: APP_ROUTES.home, icon: "home" },
  { label: "Activity", href: APP_ROUTES.activity, icon: "activity" },
  { label: "People", href: APP_ROUTES.people, icon: "people" },
];

export const MORE_ITEMS: NavItem[] = [
  { label: "Analytics", href: APP_ROUTES.analytics, icon: "analytics" },
  { label: "Budgets", href: APP_ROUTES.budgets, icon: "budget" },
  { label: "Recurring", href: APP_ROUTES.recurring, icon: "repeat" },
  { label: "Goals", href: APP_ROUTES.goals, icon: "goal" },
  { label: "Accounts", href: APP_ROUTES.accounts, icon: "wallet" },
  { label: "Categories", href: APP_ROUTES.categories, icon: "other" },
  { label: "Notifications", href: APP_ROUTES.notifications, icon: "bell" },
  { label: "History", href: APP_ROUTES.history, icon: "history" },
  { label: "Settings", href: APP_ROUTES.settings, icon: "settings" },
];

export const SIDEBAR_ITEMS: NavItem[] = [...TAB_ITEMS, ...MORE_ITEMS];

export const PULL_TRIGGER = 64;

export const PULL_LIMIT = 88;

export const REFRESH_AFTER_MS = 60_000;
