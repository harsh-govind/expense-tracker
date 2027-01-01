"use client";

import { Toggle } from "@base-ui/react/toggle";

import { PlainButton } from "@/components/ui/plain-button";
import { Icon } from "@/components/icon/icon";
import { joinClassNames } from "@/lib/styles/class-names";
import type { ChipProps, RemovableChipProps } from "@/types/ui/ui.types";

const CHIP_CLASSES =
  "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors";

const SELECTED_CLASSES = "border-primary bg-primary text-primary-foreground";

export function Chip({ isSelected, onClick, children }: ChipProps) {
  return (
    <Toggle
      pressed={isSelected}
      onPressedChange={onClick}
      className={joinClassNames(
        CHIP_CLASSES,
        isSelected
          ? SELECTED_CLASSES
          : "bg-surface text-secondary hover:bg-muted",
      )}
    >
      {children}
    </Toggle>
  );
}

export function RemovableChip({ label, onRemove }: RemovableChipProps) {
  return (
    <PlainButton
      aria-label={`Remove ${label}`}
      onClick={onRemove}
      className={joinClassNames(CHIP_CLASSES, SELECTED_CLASSES)}
    >
      {label}
      <Icon name="close" className="size-4" />
    </PlainButton>
  );
}
