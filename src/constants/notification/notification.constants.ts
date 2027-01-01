import type {
  NotificationChoices,
  NotificationKindName,
} from "@/types/notification/notification.types";

export const ONESIGNAL_API_URL = "https://api.onesignal.com";

export const ONESIGNAL_SCRIPT_URL =
  "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";

export const NOTIFICATION_CHOICES: Record<
  NotificationKindName,
  { choice: keyof NotificationChoices; label: string; detail: string }
> = {
  BUDGET: {
    choice: "budgets",
    label: "Budgets",
    detail: "When one is close to its limit or over",
  },
  BILL: {
    choice: "bills",
    label: "Recurring entries",
    detail: "Before they're due, and when they're added",
  },
  CARD: {
    choice: "cards",
    label: "Card bills",
    detail: "3 days before and on the due date",
  },
};

export const NOTIFICATION_COUNT = 50;

export const CARD_REMINDER_DAYS = 3;

export const REMINDER_HOUR = 9;
