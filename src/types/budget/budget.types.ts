import type { AccountView } from "@/types/account/account.types";
import type { CategoryView, TagView } from "@/types/category/category.types";
import type { EntryView } from "@/types/entry/entry.types";
import type { IconName } from "@/types/icon/icon.types";
import type { ToneName } from "@/types/icon/tone.types";

export type BudgetPeriodName =
  | "WEEKLY"
  | "MONTHLY"
  | "QUARTERLY"
  | "YEARLY"
  | "ONCE";

export type BudgetStatus = "ok" | "near" | "over";

export type BudgetState = "active" | "upcoming" | "ended";

export interface BudgetSchedule {
  period: BudgetPeriodName;
  startsOn: string;
  endsOn: string | null;
}

export interface BudgetRange {
  index: number;
  start: string;
  end: string;
}

export interface BudgetLimitView {
  startsOn: string;
  amount: number;
}

export interface BudgetRules extends BudgetSchedule {
  rollsOver: boolean;
  alertAt: number | null;
  limits: BudgetLimitView[];
}

export interface BudgetProgress extends BudgetRange {
  label: string;
  limit: number;
  carried: number;
  available: number;
  spent: number;
  left: number;
  percent: number;
  status: BudgetStatus;
}

export interface BudgetPace {
  elapsed: number;
  daysLeft: number;
  perDay: number;
  projected: number | null;
}

export interface BudgetInput extends BudgetSchedule {
  name: string;
  amount: number;
  rollsOver: boolean;
  alertAt: number | null;
  categoryIds: string[];
  accountIds: string[];
  tags: string[];
}

export interface BudgetView extends BudgetInput {
  id: string;
  isPaused: boolean;
  state: BudgetState;
  scope: string;
  icon: IconName;
  tone: ToneName;
  current: BudgetProgress;
  pace: BudgetPace;
}

export interface BudgetMatch {
  isRecord: boolean;
  date: string;
  categoryId: string | null;
  accountId: string | null;
  tags: string[];
}

export interface BudgetFormOptions {
  categories: CategoryView[];
  tags: TagView[];
  accounts: AccountView[];
  today: string;
}

export interface BudgetFormProps {
  budget: BudgetView | null;
  options: BudgetFormOptions;
  onDone: () => void;
}

export interface BudgetManagerProps {
  budgets: BudgetView[];
  options: BudgetFormOptions;
}

export interface BudgetDetailProps {
  budget: BudgetView;
  history: BudgetProgress[];
  selected: BudgetProgress;
  entries: EntryView[];
  hasMore: boolean;
  options: BudgetFormOptions;
}

export interface BudgetRowProps {
  budget: BudgetView;
}

export interface BudgetBarProps {
  progress: BudgetProgress;
  elapsed?: number | null;
}

export interface HomeBudgetsProps {
  budgets: BudgetView[];
}

export interface BudgetPageProps {
  params: Promise<{ budgetId: string }>;
  searchParams: Promise<{ period?: string | string[] }>;
}
