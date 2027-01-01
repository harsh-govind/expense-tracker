"use client";

import { Popover } from "@base-ui/react/popover";
import { useId, useState } from "react";
import { DayPicker } from "react-day-picker";

import { Icon } from "@/components/icon/icon";
import { CONTROL_CLASSES } from "@/constants/ui/ui.constants";
import {
  formatDate,
  fromCalendarDate,
  toCalendarDate,
  todayKey,
} from "@/lib/date/date";
import { joinClassNames } from "@/lib/styles/class-names";
import type { DatePickerProps } from "@/types/ui/ui.types";

const NAV_BUTTON_CLASSES =
  "flex size-10 items-center justify-center rounded-full text-secondary hover:bg-muted";

export function DatePicker({
  label,
  value,
  placeholder,
  onChange,
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();
  const selected = value ? toCalendarDate(value) : undefined;

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <div className="grid min-w-0 content-start gap-1.5">
        <span
          id={`${id}-label`}
          className="text-[13px] font-medium text-secondary"
        >
          {label}
        </span>
        <Popover.Trigger
          id={id}
          aria-labelledby={`${id}-label ${id}`}
          className={joinClassNames(
            CONTROL_CLASSES,
            "flex items-center justify-between gap-2 pr-3 text-left transition-colors hover:bg-muted data-popup-open:bg-muted",
          )}
        >
          {value ? (
            formatDate(value, {
              day: "numeric",
              month: "short",
              year: "numeric",
            })
          ) : (
            <span className="text-subtle">{placeholder}</span>
          )}
          <Icon name="calendar" className="size-5 text-subtle" />
        </Popover.Trigger>
      </div>
      <Popover.Portal>
        <Popover.Positioner
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-60"
        >
          <Popover.Popup
            aria-label="Choose a date"
            className="popup rounded-2xl p-3"
          >
            <DayPicker
              mode="single"
              required
              autoFocus
              showOutsideDays
              weekStartsOn={1}
              selected={selected}
              defaultMonth={selected}
              today={toCalendarDate(todayKey())}
              onSelect={(date) => {
                onChange(fromCalendarDate(date));
                setIsOpen(false);
              }}
              components={{
                Chevron: ({ orientation }) => (
                  <Icon name={orientation === "left" ? "back" : "next"} />
                ),
              }}
              classNames={{
                months: "relative",
                month_caption:
                  "flex h-10 items-center pl-2 text-[15px] font-semibold",
                nav: "absolute top-0 right-0 z-1 flex",
                button_previous: NAV_BUTTON_CLASSES,
                button_next: NAV_BUTTON_CLASSES,
                month_grid: "mt-1",
                weekday: "size-10 text-xs font-medium text-subtle",
                day: "group p-0 text-center text-sm tabular-nums",
                day_button:
                  "size-10 rounded-full hover:bg-muted group-data-today:font-bold group-data-today:underline group-data-today:underline-offset-4 group-data-outside:text-subtle group-data-selected:bg-primary group-data-selected:text-primary-foreground",
              }}
            />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
