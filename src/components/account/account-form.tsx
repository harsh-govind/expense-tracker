"use client";

import { Form } from "@base-ui/react/form";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { TonePicker } from "@/components/icon/icon-picker";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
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
import { getLimitOwners } from "@/lib/account/shared-limit";
import { formatMoney, parseMoney, toMoneyInput } from "@/lib/money/money";
import type {
  AccountFormProps,
  AccountTypeName,
} from "@/types/account/account.types";

export function AccountForm({ account, accounts, onDone }: AccountFormProps) {
  const { isPending, run } = useAction();
  const [type, setType] = useState<AccountTypeName>(account?.type ?? "BANK");
  const [tone, setTone] = useState(account?.tone ?? "blue");
  const [limitAccountId, setLimitAccountId] = useState(
    account?.limitAccountId ?? "",
  );
  const banks = accounts.filter(
    ({ type: kind, isArchived }) => kind === "BANK" && !isArchived,
  );
  const limitOwners = getLimitOwners(accounts, account?.id ?? null);
  const limitOwner = limitOwners.find(({ id }) => id === limitAccountId);
  const sharingNames = accounts
    .filter((item) => account && item.limitAccountId === account.id)
    .map(({ name }) => name);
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
          statementDay: form.get("statementDay"),
          dueDay: form.get("dueDay"),
          linkedAccountId: form.get("linkedAccountId"),
          limitAccountId,
        }),
      onDone,
    );
  }

  return (
    <Form onSubmit={handleSubmit} className="grid gap-4">
      {account ? null : (
        <Field label="Type">
          <Select
            value={type}
            options={ACCOUNT_TYPE_NAMES.map((name) => ({
              value: name,
              label: ACCOUNT_TYPES[name].label,
            }))}
            onChange={setType}
          />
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
            options={banks.map(({ id, name }) => ({ value: id, label: name }))}
            disabled={!banks.length}
          />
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
      {isCredit && limitOwners.length ? (
        <Field
          label="Limit"
          hint={
            limitOwner
              ? limitOwner.creditLimit
                ? `Together they can use ${formatMoney(limitOwner.creditLimit)}. Each card keeps its own bill.`
                : `Add a credit limit to ${limitOwner.name} to see what's left.`
              : undefined
          }
        >
          <Select
            value={limitAccountId}
            options={[
              { value: "", label: "Its own limit" },
              ...limitOwners.map(({ id, name }) => ({
                value: id,
                label: `Shared with ${name}`,
              })),
            ]}
            onChange={setLimitAccountId}
          />
        </Field>
      ) : null}
      {isCredit && !limitAccountId ? (
        <Field
          label="Credit limit (optional)"
          hint={
            sharingNames.length
              ? `Shared with ${sharingNames.join(", ")}.`
              : undefined
          }
        >
          <Input
            name="creditLimit"
            inputMode="decimal"
            defaultValue={
              account?.creditLimit ? toMoneyInput(account.creditLimit) : ""
            }
          />
        </Field>
      ) : null}
      {isCredit ? (
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Statement day"
            hint="Like 18"
            invalidMessage="Enter 1 to 31."
          >
            <Input
              name="statementDay"
              inputMode="numeric"
              pattern="[1-9]|[12][0-9]|3[01]"
              defaultValue={account?.statementDay ?? ""}
            />
          </Field>
          <Field
            label="Due day"
            hint="For bill reminders"
            invalidMessage="Enter 1 to 31."
          >
            <Input
              name="dueDay"
              inputMode="numeric"
              pattern="[1-9]|[12][0-9]|3[01]"
              defaultValue={account?.dueDay ?? ""}
            />
          </Field>
        </div>
      ) : null}
      {type === "CASH" ? null : (
        <Field
          label="Last 4 digits (optional)"
          invalidMessage="Enter 4 digits."
        >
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
    </Form>
  );
}
