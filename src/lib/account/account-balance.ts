import type { AccountView } from "@/types/account/account.types";

export function getNetBalance(accounts: AccountView[]) {
  return accounts
    .filter((account) => account.type !== "DEBIT_CARD" && !account.isArchived)
    .reduce((total, account) => total + account.balance, 0);
}
