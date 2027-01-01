import type { AccountTypeName } from "@/types/account/account.types";
import type { IconName } from "@/types/icon/icon.types";

export const ACCOUNT_TYPES: Record<
  AccountTypeName,
  { label: string; icon: IconName; balanceLabel: string }
> = {
  BANK: { label: "Bank account", icon: "bank", balanceLabel: "Balance now" },
  CREDIT_CARD: { label: "Credit card", icon: "card", balanceLabel: "Due now" },
  DEBIT_CARD: { label: "Debit card", icon: "card", balanceLabel: "" },
  CASH: { label: "Cash", icon: "cash", balanceLabel: "Cash in hand" },
  WALLET: { label: "Wallet or UPI", icon: "wallet", balanceLabel: "Balance now" },
};

export const ACCOUNT_TYPE_NAMES = Object.keys(
  ACCOUNT_TYPES,
) as AccountTypeName[];

export const ACCOUNT_NAME_LENGTH = 40;
