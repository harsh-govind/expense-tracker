"use client";

import { Icon } from "@/components/icon/icon";
import { Field, Input } from "@/components/ui/field";
import { PlainButton } from "@/components/ui/plain-button";
import type { TimePickerProps } from "@/types/ui/ui.types";

export function TimePicker({ label, value, onChange }: TimePickerProps) {
  return (
    <div className="relative min-w-0">
      <Field label={label}>
        <Input
          type="time"
          value={value ?? ""}
          onChange={(event) => onChange(event.target.value || null)}
          className="h-11 pr-9 pl-3 text-left [&::-webkit-calendar-picker-indicator]:m-0 [&::-webkit-date-and-time-value]:text-left"
        />
      </Field>
      {value ? (
        <PlainButton
          aria-label={`Clear ${label.toLowerCase()}`}
          onClick={() => onChange(null)}
          className="absolute right-0 bottom-0 flex size-11 items-center justify-center rounded-full text-subtle hover:text-foreground"
        >
          <Icon name="close" className="size-4" />
        </PlainButton>
      ) : null}
    </div>
  );
}
