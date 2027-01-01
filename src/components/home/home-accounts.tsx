import Link from "next/link";

import { AccountRow } from "@/components/account/account-row";
import { Card } from "@/components/ui/card";
import { APP_ROUTES } from "@/constants/app/app.constants";
import type { AccountManagerProps } from "@/types/account/account.types";

export function HomeAccounts({ accounts }: AccountManagerProps) {
  return (
    <Card
      title="Accounts"
      action={
        <Link
          href={APP_ROUTES.accounts}
          className="text-sm font-medium text-secondary underline underline-offset-4"
        >
          Manage
        </Link>
      }
    >
      <ul className="-my-1">
        {accounts
          .filter(({ type, isArchived }) => type !== "DEBIT_CARD" && !isArchived)
          .map((account) => (
            <li key={account.id}>
              <Link
                href={`${APP_ROUTES.activity}?account=${account.id}`}
                className="-mx-2 flex rounded-xl px-2 py-2 hover:bg-muted"
              >
                <AccountRow account={account} />
              </Link>
            </li>
          ))}
      </ul>
    </Card>
  );
}
