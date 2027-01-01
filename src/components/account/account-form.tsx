"use client";

import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { TonePicker } from "@/components/icon/icon-picker";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import {
  ACCOUNT_NAME_LENGTH,
  ACCOUNT_TYPE_NAMES,
  ACCOUNT_TYPES,
} from "@/constants/account/account.constants";
import { useAction } from "@/hooks/ui/use-action";
import {
  removeAccountAction,
  saveAccountAction,
} from "@/lib/account/account-actions";
import { parseMoney, toMoneyInput } from "@/lib/money/money";
import type {
  AccountFormProps,
  AccountTypeName,
} from "@/types/account/account.types";

export function AccountForm({ account, banks, onDone }: AccountFormProps) {
  const { isPending, run } = useAction();
  const [type, setType] = useState<AccountTypeName>(account?.type ?? "BANK");
  const [tone, setTone] = useState(account?.tone ?? "blue");
  const isCredit = type === "CREDIT_CARD";
  const isDebit = type === "DEBIT_CARD";
  const opening = account?.openingBalance ?? 0;
  const shownOpening = isCredit ? -opening : opening;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const typed = String(form.get("opening") ?? "").trim();
    const isNegative = typed.startsWith("-");
    const amount = parseMoney(typed.replace(/^-/, "") || "0");

    if (amount === null) {
      toast.error("Enter a valid balance.");
      return;
    }

    const signed = isNegative ? -amount : amount;

    run(
      () =>
        saveAccountAction(account?.id ?? null, {
          type,
          tone,
          name: form.get("name"),
          lastFour: form.get("lastFour"),
          openingBalance: isCredit ? -signed : signed,
          creditLimit: parseMoney(String(form.get("creditLimit") ?? "")),
          linkedAccountId: form.get("linkedAccountId"),
        }),
      onDone,
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      {account ? null : (
        <Field label="Type">
          <Select
            value={type}
            onChange={(event) => setType(event.target.value as AccountTypeName)}
          >
            {ACCOUNT_TYPE_NAMES.map((name) => (
              <option key={name} value={name}>
                {ACCOUNT_TYPES[name].label}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <Field label="Name">
        <Input
          name="name"
          defaultValue={account?.name}
          maxLength={ACCOUNT_NAME_LENGTH}
          placeholder={ACCOUNT_TYPES[type].label}
          required
        />
      </Field>
      {isDebit ? (
        <Field
          label="Bank account"
          hint={
            banks.length
              ? "Spending on this card comes out of this account."
              : "Add a bank account first, then its debit card."
          }
        >
          <Select
            name="linkedAccountId"
            defaultValue={account?.linkedAccountId ?? banks[0]?.id}
            disabled={!banks.length}
          >
            {banks.map((bank) => (
              <option key={bank.id} value={bank.id}>
                {bank.name}
              </option>
            ))}
          </Select>
        </Field>
      ) : (
        <Field
          label={
            account
              ? isCredit
                ? "Starting due"
                : "Starting balance"
              : ACCOUNT_TYPES[type].balanceLabel
          }
          hint={
            account ? "Before anything you've added in the app." : undefined
          }
        >
          <Input
            name="opening"
            inputMode="decimal"
            placeholder="0"
            defaultValue={
              shownOpening
                ? `${shownOpening < 0 ? "-" : ""}${toMoneyInput(Math.abs(shownOpening))}`
                : ""
            }
          />
        </Field>
      )}
      {isCredit ? (
        <Field label="Credit limit (optional)">
          <Input
            name="creditLimit"
            inputMode="decimal"
            defaultValue={
              account?.creditLimit ? toMoneyInput(account.creditLimit) : ""
            }
          />
        </Field>
      ) : null}
      {type === "CASH" ? null : (
        <Field label="Last 4 digits (optional)">
          <Input
            name="lastFour"
            inputMode="numeric"
            pattern="[0-9]{4}"
            maxLength={4}
            defaultValue={account?.lastFour ?? ""}
          />
        </Field>
      )}
      <TonePicker value={tone} onChange={setTone} />
      <Button
        type="submit"
        isPending={isPending}
        disabled={isDebit && !banks.length}
      >
        {account ? "Save" : "Add account"}
      </Button>
      {account ? (
        <Button
          variant="danger"
          disabled={isPending}
          onClick={() => run(() => removeAccountAction(account.id), onDone)}
        >
          Remove account
        </Button>
      ) : null}
    </form>
  );
}
