import type { ToneName } from "@/types/icon/tone.types";

export type AccountTypeName =
  | "BANK"
  | "CREDIT_CARD"
  | "DEBIT_CARD"
  | "CASH"
  | "WALLET";

export interface AccountView {
  id: string;
  name: string;
  type: AccountTypeName;
  tone: ToneName;
  lastFour: string | null;
  openingBalance: number;
  creditLimit: number | null;
  statementDay: number | null;
  dueDay: number | null;
  linkedAccountId: string | null;
  limitAccountId: string | null;
  limitLeft: number | null;
  isLimitShared: boolean;
  balance: number;
  isArchived: boolean;
}

export interface AccountInput {
  name: string;
  type: AccountTypeName;
  tone: ToneName;
  lastFour: string | null;
  openingBalance: number;
  creditLimit: number | null;
  statementDay: number | null;
  dueDay: number | null;
  linkedAccountId: string | null;
  limitAccountId: string | null;
}

export interface AccountManagerProps {
  accounts: AccountView[];
}

export interface AccountsViewProps extends AccountManagerProps {
  cycles: CardCycle[];
  today: string;
}

export interface AccountFormProps {
  account: AccountView | null;
  accounts: AccountView[];
  onDone: () => void;
}

export interface AccountRowProps {
  account: AccountView;
  linkedName?: string;
}

export interface CardDates {
  statementOn: string;
  dueOn: string;
  nextStatementOn: string;
}

export interface CardCycle extends CardDates {
  accountId: string;
  name: string;
  tone: ToneName;
  statementDue: number;
  remaining: number;
  spentSince: number;
}

export interface CardBillsProps {
  cycles: CardCycle[];
  today: string;
}
