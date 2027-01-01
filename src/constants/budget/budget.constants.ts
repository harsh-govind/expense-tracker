import type { BudgetPeriodName } from "@/types/budget/budget.types";
import type { Option } from "@/types/ui/ui.types";

export const BUDGET_PERIODS: readonly Option<BudgetPeriodName>[] = [
  { value: "WEEKLY", label: "Every week" },
  { value: "MONTHLY", label: "Every month" },
  { value: "QUARTERLY", label: "Every 3 months" },
  { value: "YEARLY", label: "Every year" },
  { value: "ONCE", label: "Doesn't repeat" },
];

export const BUDGET_PERIOD_MONTHS = {
  MONTHLY: 1,
  QUARTERLY: 3,
  YEARLY: 12,
} as const;

export const BUDGET_ALERTS: readonly Option<string>[] = [
  { value: "50", label: "At 50%" },
  { value: "75", label: "At 75%" },
  { value: "80", label: "At 80%" },
  { value: "90", label: "At 90%" },
  { value: "", label: "Only when it's over" },
];

export const BUDGET_LIMITS = {
  name: 40,
  choices: 100,
  yearsBack: 10,
  yearsAhead: 10,
} as const;

export const BUDGET_HISTORY_COUNT = 12;

export const BUDGET_HOME_COUNT = 3;

export const BUDGET_PROJECTION_DAYS = 3;
