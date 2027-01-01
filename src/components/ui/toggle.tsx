"use client";

import { Switch } from "@base-ui/react/switch";

import type { ToggleProps } from "@/types/ui/ui.types";

export function Toggle({ isOn, onChange }: ToggleProps) {
  return (
    <Switch.Root
      checked={isOn}
      onCheckedChange={onChange}
      className="flex h-7 w-12 shrink-0 cursor-pointer rounded-full bg-border p-0.5 transition-colors data-checked:bg-primary"
    >
      <Switch.Thumb className="size-6 rounded-full bg-white shadow-sm transition-transform data-checked:translate-x-5 data-checked:bg-primary-foreground" />
    </Switch.Root>
  );
}
