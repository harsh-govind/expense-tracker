"use client";

import { Form } from "@base-ui/react/form";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { TagInput } from "@/components/entry/tag-input";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, Input } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  BUDGET_ALERTS,
  BUDGET_LIMITS,
  BUDGET_PERIODS,
} from "@/constants/budget/budget.constants";
import { useAction } from "@/hooks/ui/use-action";
import { saveBudgetAction } from "@/lib/budget/budget-actions";
import { addDays } from "@/lib/date/date";
import { parseMoney, toMoneyInput } from "@/lib/money/money";
import type {
  BudgetFormProps,
  BudgetPeriodName,
} from "@/types/budget/budget.types";

const DEFAULT_ALERT = 80;

const ONE_OFF_DAYS = 6;

function getDefaultStart(period: BudgetPeriodName, today: string) {
  if (period === "WEEKLY" || period === "ONCE") {
    return today;
  }

  return period === "YEARLY"
    ? `${today.slice(0, 4)}-01-01`
    : `${today.slice(0, 7)}-01`;
}

function toggle(values: string[], value: string) {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

export function BudgetForm({ budget, options, onDone }: BudgetFormProps) {
  const { categories, accounts, tags: allTags, today } = options;
  const { isPending, run } = useAction();
  const [period, setPeriod] = useState<BudgetPeriodName>(
    budget?.period ?? "MONTHLY",
  );
  const [startsOn, setStartsOn] = useState(
    budget?.startsOn ?? getDefaultStart("MONTHLY", today),
  );
  const [endsOn, setEndsOn] = useState(budget?.endsOn ?? null);
  const [categoryIds, setCategoryIds] = useState(budget?.categoryIds ?? []);
  const [accountIds, setAccountIds] = useState(budget?.accountIds ?? []);
  const [tags, setTags] = useState(budget?.tags ?? []);
  const [rollsOver, setRollsOver] = useState(budget?.rollsOver ?? false);
  const [alertAt, setAlertAt] = useState(
    budget ? budget.alertAt : DEFAULT_ALERT,
  );
  const isOnce = period === "ONCE";
  const hasNewSchedule =
    budget !== null &&
    (budget.period !== period || budget.startsOn !== startsOn);

  function changePeriod(next: BudgetPeriodName) {
    setPeriod(next);

    if (!budget) {
      const start = getDefaultStart(next, today);
      setStartsOn(start);
      setEndsOn(next === "ONCE" ? addDays(start, ONE_OFF_DAYS) : null);
    } else if (next === "ONCE" && !endsOn) {
      setEndsOn(addDays(startsOn, ONE_OFF_DAYS));
    }
  }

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
        saveBudgetAction(budget?.id ?? null, {
          name: form.get("name"),
          amount,
          period,
          startsOn,
          endsOn,
          rollsOver,
          alertAt,
          categoryIds,
          accountIds,
          tags,
        }),
      onDone,
    );
  }

  return (
    <Form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
      <Field
        label="Amount"
        hint={
          hasNewSchedule
            ? "Changing the schedule uses this amount for earlier periods too."
            : budget && !isOnce
              ? "A new amount starts from this period. Earlier ones keep theirs."
              : undefined
        }
      >
        <Input
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          defaultValue={budget ? toMoneyInput(budget.amount) : ""}
          required
        />
      </Field>
      <Field label="Name (optional)">
        <Input
          name="name"
          autoComplete="off"
          placeholder="Named after what it covers"
          defaultValue={budget?.name}
          maxLength={BUDGET_LIMITS.name}
        />
      </Field>
      <Field label="Repeats">
        <Select
          value={period}
          options={BUDGET_PERIODS}
          onChange={changePeriod}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <DatePicker label="Starts on" value={startsOn} onChange={setStartsOn} />
        {endsOn ? (
          <DatePicker label="Ends on" value={endsOn} onChange={setEndsOn} />
        ) : null}
      </div>
      {isOnce ? null : (
        <label className="flex cursor-pointer items-center justify-between gap-3 text-[15px] font-medium">
          Stop on a date
          <Switch
            isOn={endsOn !== null}
            onChange={(isOn) =>
              setEndsOn(
                isOn ? `${Number(startsOn.slice(0, 4)) + 1}-12-31` : null,
              )
            }
          />
        </label>
      )}

      <div className="grid gap-4 border-t pt-4">
        <div>
          <p className="text-[15px] font-semibold">What counts</p>
          <p className="text-[13px] text-subtle">
            Pick nothing to count all your spending. Splits count only your
            share.
          </p>
        </div>
        <div className="grid gap-2">
          <span className="text-[13px] font-medium text-secondary">
            Categories
          </span>
          <div
            role="group"
            aria-label="Categories"
            className="flex flex-wrap gap-2"
          >
            {categories.map(({ id, name }) => (
              <Chip
                key={id}
                isSelected={categoryIds.includes(id)}
                onClick={() => setCategoryIds(toggle(categoryIds, id))}
              >
                {name}
              </Chip>
            ))}
          </div>
        </div>
        <TagInput tags={allTags} value={tags} onChange={setTags} />
        <div className="grid gap-2">
          <span className="text-[13px] font-medium text-secondary">
            Accounts
          </span>
          <div
            role="group"
            aria-label="Accounts"
            className="flex flex-wrap gap-2"
          >
            {accounts
              .filter(
                ({ id, isArchived }) => !isArchived || accountIds.includes(id),
              )
              .map(({ id, name }) => (
                <Chip
                  key={id}
                  isSelected={accountIds.includes(id)}
                  onClick={() => setAccountIds(toggle(accountIds, id))}
                >
                  {name}
                </Chip>
              ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 border-t pt-4">
        {isOnce ? null : (
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="grid">
              <span className="text-[15px] font-medium">Carry over</span>
              <span className="text-[13px] text-subtle">
                What&apos;s left moves to the next period. Overspending comes
                out of it.
              </span>
            </span>
            <Switch isOn={rollsOver} onChange={setRollsOver} />
          </label>
        )}
        <Field label="Warn me">
          <Select
            value={alertAt === null ? "" : String(alertAt)}
            options={BUDGET_ALERTS}
            onChange={(value) => setAlertAt(value ? Number(value) : null)}
          />
        </Field>
      </div>

      <Button type="submit" isPending={isPending}>
        {budget ? "Save" : "Add budget"}
      </Button>
    </Form>
  );
}
