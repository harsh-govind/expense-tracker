"use client";

import { useState } from "react";

import { AccountForm } from "@/components/account/account-form";
import { AccountRow } from "@/components/account/account-row";
import { CardBills } from "@/components/account/card-bills";
import { Icon } from "@/components/icon/icon";
import { PageHeader } from "@/components/layout/page-header";
import { AmountsToggle } from "@/components/money/amounts-toggle";
import { Money } from "@/components/money/money";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { PlainButton } from "@/components/ui/plain-button";
import { Sheet } from "@/components/ui/sheet";
import { useAction } from "@/hooks/ui/use-action";
import { restoreAccountAction } from "@/lib/account/account-actions";
import { getNetBalance } from "@/lib/account/account-balance";
import type {
  AccountsViewProps,
  AccountView,
} from "@/types/account/account.types";

export function AccountManager({ accounts, cycles, today }: AccountsViewProps) {
  const { isPending, run } = useAction();
  const [editing, setEditing] = useState<AccountView | "new" | null>(null);
  const active = accounts.filter((account) => !account.isArchived);
  const archived = accounts.filter((account) => account.isArchived);

  function linkedName(account: AccountView) {
    return accounts.find(({ id }) => id === account.linkedAccountId)?.name;
  }

  return (
    <>
      <PageHeader
        title="Accounts"
        action={
          <>
            <AmountsToggle />
            <Button variant="secondary" onClick={() => setEditing("new")}>
              <Icon name="plus" />
              Add
            </Button>
          </>
        }
      />
      <Card>
        <p className="text-sm text-secondary">Total, after card dues</p>
        <p className="text-[28px] font-semibold tracking-tight">
          <Money amount={getNetBalance(accounts)} />
        </p>
      </Card>
      <Card>
        {active.length ? (
          <ul className="-my-1 divide-y">
            {active.map((account) => (
              <li key={account.id}>
                <PlainButton
                  onClick={() => setEditing(account)}
                  className="flex w-full py-3"
                >
                  <AccountRow
                    account={account}
                    linkedName={linkedName(account)}
                  />
                </PlainButton>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No accounts yet"
            description="Add a bank account, card, cash or wallet to start tracking."
          />
        )}
      </Card>
      <CardBills cycles={cycles} today={today} />
      {archived.length ? (
        <Card title="Removed">
          <ul className="-my-1 divide-y">
            {archived.map((account) => (
              <li
                key={account.id}
                className="flex items-center justify-between gap-3 py-2"
              >
                <span className="truncate text-[15px] text-secondary">
                  {account.name}
                </span>
                <Button
                  variant="ghost"
                  disabled={isPending}
                  onClick={() => run(() => restoreAccountAction(account.id))}
                >
                  Restore
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <Sheet
        title={editing === "new" ? "Add account" : "Edit account"}
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
      >
        <AccountForm
          account={editing === "new" ? null : editing}
          accounts={accounts}
          onDone={() => setEditing(null)}
        />
      </Sheet>
    </>
  );
}
