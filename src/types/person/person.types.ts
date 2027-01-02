import type { AccountView } from "@/types/account/account.types";
import type { ToneName } from "@/types/icon/tone.types";

export type SettlementDirectionName = "RECEIVED" | "PAID";

export interface PersonInput {
  name: string;
  tone: ToneName;
}

export interface PersonView extends PersonInput {
  id: string;
  balance: number;
}

export interface SettlementInput {
  personId: string;
  direction: SettlementDirectionName;
  amount: number;
  date: string;
  note: string;
  accountId: string | null;
}

export type SettlementDraft = Omit<SettlementInput, "personId" | "date">;

export interface PersonHistoryItem {
  id: string;
  kind: "entry" | "refund" | "settlement";
  title: string;
  detail: string;
  date: string;
  change: number;
  settlement?: SettlementDraft;
}

export type CreatePersonResult =
  | { ok: true; id: string; person: PersonView }
  | { ok: false; error: string };

export interface PersonAvatarProps {
  name: string;
  tone: ToneName;
  size?: "sm" | "md";
}

export interface PersonBalanceProps {
  balance: number;
}

export interface PeopleManagerProps {
  people: PersonView[];
}

export interface PersonPickerProps {
  people: PersonView[];
  selected: string[];
  onChange: (selected: string[]) => void;
}

export interface PersonFormProps {
  person: PersonView | null;
  onDone: () => void;
}

export interface PersonDetailProps {
  person: PersonView;
  history: PersonHistoryItem[];
  shareUrl: string | null;
  accounts: AccountView[];
  today: string;
}

export interface SettleFormProps {
  settlement: PersonHistoryItem | null;
  person: PersonView;
  accounts: AccountView[];
  today: string;
  onDone: () => void;
}

export interface PersonPageProps {
  params: Promise<{ personId: string }>;
}
