"use client";

import { Form } from "@base-ui/react/form";
import { type FormEvent, useState } from "react";

import { IconPicker, TonePicker } from "@/components/icon/icon-picker";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, Input } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { GOAL_LIMITS } from "@/constants/goal/goal.constants";
import { useAction } from "@/hooks/ui/use-action";
import { addMonths } from "@/lib/date/date";
import { saveGoalAction } from "@/lib/goal/goal-actions";
import { parseMoney, toMoneyInput } from "@/lib/money/money";
import type { GoalFormProps } from "@/types/goal/goal.types";

const DEFAULT_MONTHS = 12;

export function GoalForm({ goal, today, onDone }: GoalFormProps) {
  const { isPending, run } = useAction();
  const [icon, setIcon] = useState(goal?.icon ?? "travel");
  const [tone, setTone] = useState(goal?.tone ?? "green");
  const [targetOn, setTargetOn] = useState(goal?.targetOn ?? null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(
      () =>
        saveGoalAction(goal?.id ?? null, {
          name: form.get("name"),
          target: parseMoney(String(form.get("target") ?? "")),
          targetOn,
          icon,
          tone,
        }),
      onDone,
    );
  }

  return (
    <Form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
      <Field label="What for">
        <Input
          name="name"
          placeholder="Goa trip"
          autoComplete="off"
          defaultValue={goal?.name}
          maxLength={GOAL_LIMITS.name}
          required
        />
      </Field>
      <Field label="Amount">
        <Input
          name="target"
          inputMode="decimal"
          placeholder="0"
          autoComplete="off"
          defaultValue={goal ? toMoneyInput(goal.target) : ""}
          required
        />
      </Field>
      <label className="flex cursor-pointer items-center justify-between gap-3 text-[15px] font-medium">
        Reach it by a date
        <Switch
          isOn={targetOn !== null}
          onChange={(isOn) =>
            setTargetOn(
              isOn
                ? `${addMonths(today.slice(0, 7), DEFAULT_MONTHS)}-01`
                : null,
            )
          }
        />
      </label>
      {targetOn ? (
        <DatePicker label="Date" value={targetOn} onChange={setTargetOn} />
      ) : null}
      <TonePicker value={tone} onChange={setTone} />
      <IconPicker value={icon} tone={tone} onChange={setIcon} />
      <Button type="submit" isPending={isPending}>
        {goal ? "Save" : "Add goal"}
      </Button>
    </Form>
  );
}
