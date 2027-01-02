import type {
  BudgetPeriodName,
  BudgetSchedule,
} from "@/types/budget/budget.types";
import type { EntryDraft, EntryTypeName } from "@/types/entry/entry.types";
import type { IconName } from "@/types/icon/icon.types";
import type { ToneName } from "@/types/icon/tone.types";

export type RecurringPeriodName = Exclude<BudgetPeriodName, "ONCE">;

export type RecurringTemplate = Omit<
  EntryDraft,
  "id" | "date" | "time" | "attachments" | "refundOf" | "refunds"
>;

export interface RecurringSchedule extends BudgetSchedule {
  period: RecurringPeriodName;
}

export interface RecurringInput extends RecurringSchedule {
  template: RecurringTemplate;
  isAutomatic: boolean;
  remindDays: number | null;
}

export interface RecurringView extends RecurringInput {
  id: string;
  title: string;
  type: EntryTypeName;
  amount: number;
  icon: IconName;
  tone: ToneName;
  detail: string;
  nextOn: string | null;
  isPaused: boolean;
  lastError: string | null;
}

export interface UpcomingItem {
  key: string;
  recurringId: string | null;
  title: string;
  type: EntryTypeName;
  amount: number;
  date: string;
  icon: IconName;
  tone: ToneName;
  isNext: boolean;
  isAutomatic: boolean;
  href: string;
}

export interface RepeatState {
  period: RecurringPeriodName | null;
  endsOn: string | null;
  isAutomatic: boolean;
  remindDays: number | null;
}

export interface RepeatFieldsProps {
  value: RepeatState;
  startsOn: string;
  isRequired: boolean;
  onChange: (value: RepeatState) => void;
}

export interface RecurringManagerProps {
  items: RecurringView[];
  upcoming: UpcomingItem[];
  today: string;
}

export interface UpcomingListProps {
  items: UpcomingItem[];
  today: string;
  hasActions?: boolean;
}

export interface RecurringFormPageProps {
  params: Promise<{ recurringId: string }>;
}

export interface RecurringActionsProps {
  recurring: RecurringView;
}
