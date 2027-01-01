"use client";

import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { SETTLEMENT_NOTE_LENGTH } from "@/constants/person/person.constants";
import { useAction } from "@/hooks/ui/use-action";
import { parseMoney, toMoneyInput } from "@/lib/money/money";
import { createSettlementAction } from "@/lib/person/person-actions";
import type {
  SettlementDirectionName,
  SettleFormProps,
} from "@/types/person/person.types";

export function SettleForm({
  person,
  accounts,
  today,
  onDone,
}: SettleFormProps) {
  const { isPending, run } = useAction();
  const [direction, setDirection] = useState<SettlementDirectionName>(
    person.balance < 0 ? "PAID" : "RECEIVED",
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = parseMoney(String(form.get("amount") ?? ""));

    if (!amount) {
      toast.error("Enter an amount.");
      return;
    }

    run(
      () =>
        createSettlementAction({
          personId: person.id,
          direction,
          amount,
          date: form.get("date"),
          accountId: form.get("accountId"),
          note: form.get("note"),
        }),
      onDone,
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <Segmented
        label="Who paid"
        value={direction}
        options={[
          { value: "RECEIVED", label: "They paid me" },
          { value: "PAID", label: "I paid them" },
        ]}
        onChange={setDirection}
      />
      <Field label="Amount">
        <Input
          name="amount"
          inputMode="decimal"
          defaultValue={
            person.balance ? toMoneyInput(Math.abs(person.balance)) : ""
          }
          required
        />
      </Field>
      <Field label={direction === "PAID" ? "From account" : "Into account"}>
        <Select name="accountId" defaultValue={accounts[0]?.id ?? ""}>
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
          <option value="">Don&apos;t change any account</option>
        </Select>
      </Field>
      <Field label="Date">
        <Input name="date" type="date" defaultValue={today} required />
      </Field>
      <Field label="Note (optional)">
        <Input name="note" maxLength={SETTLEMENT_NOTE_LENGTH} />
      </Field>
      <Button type="submit" isPending={isPending}>
        Save
      </Button>
    </form>
  );
}
