import type { PickerIconName } from "@/types/icon/icon.types";
import type { ToneName } from "@/types/icon/tone.types";

export interface GoalInput {
  name: string;
  icon: PickerIconName;
  tone: ToneName;
  target: number;
  targetOn: string | null;
}

export interface GoalDepositInput {
  amount: number;
  date: string;
  note: string;
}

export interface GoalDepositView extends GoalDepositInput {
  id: string;
}

export interface GoalView extends GoalInput {
  id: string;
  saved: number;
  left: number;
  percent: number;
  perMonth: number | null;
  deposits: GoalDepositView[];
}

export interface GoalManagerProps {
  goals: GoalView[];
  today: string;
}

export interface GoalDetailProps {
  goal: GoalView;
  today: string;
}

export interface GoalFormProps {
  goal: GoalView | null;
  today: string;
  onDone: () => void;
}

export interface GoalDepositFormProps {
  goalId: string;
  today: string;
  isWithdrawal: boolean;
  onDone: () => void;
}

export interface GoalRowProps {
  goal: GoalView;
}

export interface GoalPageProps {
  params: Promise<{ goalId: string }>;
}
