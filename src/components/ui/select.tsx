"use client";

import { Select as BaseSelect } from "@base-ui/react/select";

import { Icon } from "@/components/icon/icon";
import { CONTROL_CLASSES } from "@/constants/ui/ui.constants";
import { joinClassNames } from "@/lib/styles/class-names";
import type { SelectProps } from "@/types/ui/ui.types";

export function Select<Value extends string>({
  options,
  onChange,
  className,
  "aria-label": ariaLabel,
  ...props
}: SelectProps<Value>) {
  return (
    <BaseSelect.Root
      items={options}
      onValueChange={(value) => {
        if (value !== null) {
          onChange?.(value);
        }
      }}
      {...props}
    >
      <BaseSelect.Trigger
        aria-label={ariaLabel}
        className={joinClassNames(
          CONTROL_CLASSES,
          "flex items-center justify-between gap-2 pr-3 text-left transition-colors hover:bg-muted data-popup-open:bg-muted data-disabled:pointer-events-none data-disabled:opacity-50",
          className,
        )}
      >
        <BaseSelect.Value className="truncate" />
        <BaseSelect.Icon className="text-subtle transition-transform data-popup-open:rotate-180">
          <Icon name="next" className="size-4 rotate-90" />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          sideOffset={6}
          collisionPadding={12}
          alignItemWithTrigger={false}
          className="z-60 outline-none"
        >
          <BaseSelect.Popup className="popup min-w-(--anchor-width) max-w-(--available-width) rounded-2xl p-1">
            <BaseSelect.List className="max-h-[min(20rem,var(--available-height))] overflow-y-auto overscroll-contain outline-none">
              {options.map(({ value, label }) => (
                <BaseSelect.Item
                  key={value}
                  value={value}
                  className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl px-3 text-[15px] outline-none select-none data-highlighted:bg-muted data-selected:font-medium"
                >
                  <BaseSelect.ItemText className="truncate">
                    {label}
                  </BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator>
                    <Icon name="check" className="size-4" />
                  </BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
