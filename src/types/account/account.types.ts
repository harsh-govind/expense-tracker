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
  linkedAccountId: string | null;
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
  linkedAccountId: string | null;
}

export interface AccountManagerProps {
  accounts: AccountView[];
}

export interface AccountFormProps {
  account: AccountView | null;
  banks: AccountView[];
  onDone: () => void;
}

export interface AccountRowProps {
  account: AccountView;
  linkedName?: string;
}
