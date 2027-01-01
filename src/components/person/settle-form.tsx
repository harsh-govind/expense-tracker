"use client";

import { Form } from "@base-ui/react/form";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, Input } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import { SETTLEMENT_NOTE_LENGTH } from "@/constants/person/person.constants";
import { useAction } from "@/hooks/ui/use-action";
import { parseMoney, toMoneyInput } from "@/lib/money/money";
import { saveSettlementAction } from "@/lib/person/person-actions";
import type {
  SettlementDirectionName,
  SettleFormProps,
} from "@/types/person/person.types";

export function SettleForm({
  settlement,
  person,
  accounts,
  today,
  onDone,
}: SettleFormProps) {
  const { isPending, run } = useAction();
  const draft = settlement?.settlement;
  const [direction, setDirection] = useState<SettlementDirectionName>(
    draft?.direction ?? (person.balance < 0 ? "PAID" : "RECEIVED"),
  );
  const [date, setDate] = useState(settlement?.date ?? today);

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
        saveSettlementAction(settlement?.id ?? null, {
          personId: person.id,
          direction,
          amount,
          date,
          accountId: form.get("accountId"),
          note: form.get("note"),
        }),
      onDone,
    );
  }

  return (
    <Form onSubmit={handleSubmit} className="grid gap-4">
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
            draft || person.balance
              ? toMoneyInput(draft?.amount ?? Math.abs(person.balance))
              : ""
          }
          required
        />
      </Field>
      <Field label={direction === "PAID" ? "From account" : "Into account"}>
        <Select
          name="accountId"
          defaultValue={
            draft ? (draft.accountId ?? "") : (accounts[0]?.id ?? "")
          }
          options={[
            ...accounts.map(({ id, name }) => ({ value: id, label: name })),
            { value: "", label: "Don't change any account" },
          ]}
        />
      </Field>
      <DatePicker label="Date" value={date} onChange={setDate} />
      <Field label="Note (optional)">
        <Input
          name="note"
          defaultValue={draft?.note}
          maxLength={SETTLEMENT_NOTE_LENGTH}
        />
      </Field>
      <Button type="submit" isPending={isPending}>
        Save
      </Button>
    </Form>
  );
}
