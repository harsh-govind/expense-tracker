"use client";

import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";

import type { SegmentedProps } from "@/types/ui/ui.types";

export function Segmented<Value extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedProps<Value>) {
  return (
    <ToggleGroup
      aria-label={label}
      value={[value]}
      onValueChange={([next]) => {
        if (next) {
          onChange(next);
        }
      }}
      className="flex rounded-xl bg-muted p-1"
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          value={option.value}
          className="min-h-9 flex-1 rounded-lg px-2 text-sm font-medium text-secondary transition-colors hover:text-foreground data-pressed:bg-surface data-pressed:text-foreground data-pressed:shadow-sm dark:data-pressed:bg-border"
        >
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
