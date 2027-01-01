import type { RecurringPeriodName } from "@/types/recurring/recurring.types";
import type { Option } from "@/types/ui/ui.types";

export const RECURRING_PERIODS: readonly Option<RecurringPeriodName>[] = [
  { value: "WEEKLY", label: "Every week" },
  { value: "MONTHLY", label: "Every month" },
  { value: "QUARTERLY", label: "Every 3 months" },
  { value: "YEARLY", label: "Every year" },
];

export const RECURRING_REMINDERS: readonly Option<string>[] = [
  { value: "", label: "No reminder" },
  { value: "1", label: "1 day before" },
  { value: "3", label: "3 days before" },
  { value: "7", label: "A week before" },
];

export const RECURRING_CATCH_UP = 120;

export const UPCOMING_DAYS = 30;

export const UPCOMING_HOME_COUNT = 3;
