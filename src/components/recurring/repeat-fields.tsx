"use client";

import { DatePicker } from "@/components/ui/date-picker";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  RECURRING_PERIODS,
  RECURRING_REMINDERS,
} from "@/constants/recurring/recurring.constants";
import type { RepeatFieldsProps } from "@/types/recurring/recurring.types";

export function RepeatFields({
  value,
  startsOn,
  isRequired,
  onChange,
}: RepeatFieldsProps) {
  const { period, endsOn, isAutomatic, remindDays } = value;

  return (
    <div className="grid gap-4">
      <Field label="Repeats">
        <Select
          value={period ?? ""}
          options={[
            ...(isRequired
              ? []
              : [{ value: "" as const, label: "Doesn't repeat" }]),
            ...RECURRING_PERIODS,
          ]}
          onChange={(next) => onChange({ ...value, period: next || null })}
        />
      </Field>
      {period ? (
        <>
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span>
              <span className="block text-[15px] font-medium">
                Add it by itself
              </span>
              <span className="block text-[13px] text-subtle">
                {isAutomatic
                  ? "Past dates are filled in too."
                  : "You'll get a reminder to add it on the day."}
              </span>
            </span>
            <Switch
              isOn={isAutomatic}
              onChange={(isOn) => onChange({ ...value, isAutomatic: isOn })}
            />
          </label>
          <Field label="Remind me">
            <Select
              value={remindDays === null ? "" : String(remindDays)}
              options={RECURRING_REMINDERS}
              onChange={(next) =>
                onChange({ ...value, remindDays: next ? Number(next) : null })
              }
            />
          </Field>
          <label className="flex cursor-pointer items-center justify-between gap-3 text-[15px] font-medium">
            Stop on a date
            <Switch
              isOn={endsOn !== null}
              onChange={(isOn) =>
                onChange({
                  ...value,
                  endsOn: isOn
                    ? `${Number(startsOn.slice(0, 4)) + 1}-12-31`
                    : null,
                })
              }
            />
          </label>
          {endsOn ? (
            <DatePicker
              label="Ends on"
              value={endsOn}
              onChange={(next) => onChange({ ...value, endsOn: next })}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
