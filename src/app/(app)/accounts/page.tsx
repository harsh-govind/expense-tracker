import type { Metadata } from "next";

import { AccountManager } from "@/components/account/account-manager";
import { todayKey } from "@/lib/date/date";
import { getAccounts } from "@/services/account/account.service";
import { getCardCycles } from "@/services/account/card.service";
import { requireUser } from "@/services/auth/session.service";

export const metadata: Metadata = {
  title: "Accounts",
};

export default async function AccountsPage() {
  const user = await requireUser();

  const [accounts, cycles] = await Promise.all([
    getAccounts(user.id),
    getCardCycles(user.id),
  ]);

  return (
    <AccountManager accounts={accounts} cycles={cycles} today={todayKey()} />
  );
}
