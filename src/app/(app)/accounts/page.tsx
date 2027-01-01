import type { Metadata } from "next";

import { AccountManager } from "@/components/account/account-manager";
import { getAccounts } from "@/services/account/account.service";
import { requireUser } from "@/services/auth/session.service";

export const metadata: Metadata = {
  title: "Accounts",
};

export default async function AccountsPage() {
  const user = await requireUser();

  return <AccountManager accounts={await getAccounts(user.id)} />;
}
