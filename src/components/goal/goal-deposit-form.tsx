"use client";

import { Form } from "@base-ui/react/form";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, Input } from "@/components/ui/field";
import { GOAL_LIMITS } from "@/constants/goal/goal.constants";
import { useAction } from "@/hooks/ui/use-action";
import { addGoalDepositAction } from "@/lib/goal/goal-actions";
import { parseMoney } from "@/lib/money/money";
import type { GoalDepositFormProps } from "@/types/goal/goal.types";

export function GoalDepositForm({
  goalId,
  today,
  isWithdrawal,
  onDone,
}: GoalDepositFormProps) {
  const { isPending, run } = useAction();
  const [date, setDate] = useState(today);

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
        addGoalDepositAction(goalId, {
          amount: isWithdrawal ? -amount : amount,
          date,
          note: form.get("note"),
        }),
      onDone,
    );
  }

  return (
    <Form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
      <p className="text-sm text-secondary">
        This only tracks the goal. Your account balances stay the same.
      </p>
      <Field label="Amount">
        <Input
          name="amount"
          inputMode="decimal"
          placeholder="0"
          autoComplete="off"
          required
        />
      </Field>
      <DatePicker label="Date" value={date} onChange={setDate} />
      <Field label="Note (optional)">
        <Input name="note" maxLength={GOAL_LIMITS.note} autoComplete="off" />
      </Field>
      <Button type="submit" isPending={isPending}>
        {isWithdrawal ? "Take out" : "Add money"}
      </Button>
    </Form>
  );
}
