"use client";

import { Toggle } from "@base-ui/react/toggle";
import type { CSSProperties } from "react";

import { Icon } from "@/components/icon/icon";
import { TONES } from "@/constants/icon/tone.constants";
import { PICKER_ICON_NAMES } from "@/lib/icon/icon-input";
import { joinClassNames } from "@/lib/styles/class-names";
import type {
  IconPickerProps,
  TonePickerProps,
} from "@/types/icon/icon.types";

export function IconPicker({ value, tone, onChange }: IconPickerProps) {
  return (
    <div
      role="group"
      aria-label="Icon"
      style={{ "--tone": `var(--tone-${tone})` } as CSSProperties}
      className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5"
    >
      {PICKER_ICON_NAMES.map((name) => (
        <Toggle
          key={name}
          aria-label={name}
          pressed={name === value}
          onPressedChange={() => onChange(name)}
          className={joinClassNames(
            "flex h-11 items-center justify-center rounded-xl transition-colors",
            name === value
              ? "tone-tile ring-2 ring-(--tone)"
              : "text-secondary hover:bg-muted",
          )}
        >
          <Icon name={name} />
        </Toggle>
      ))}
    </div>
  );
}

export function TonePicker({ value, onChange }: TonePickerProps) {
  return (
    <div role="group" aria-label="Color" className="flex flex-wrap gap-1">
      {TONES.map((tone) => (
        <Toggle
          key={tone}
          aria-label={tone}
          pressed={tone === value}
          onPressedChange={() => onChange(tone)}
          className="flex size-9 items-center justify-center rounded-full"
        >
          <span
            style={{ background: `var(--tone-${tone})` }}
            className={joinClassNames(
              "size-6 rounded-full",
              tone === value &&
                "ring-2 ring-foreground ring-offset-2 ring-offset-surface",
            )}
          />
        </Toggle>
      ))}
    </div>
  );
}
