import { joinClassNames } from "@/lib/styles/class-names";
import type { SegmentedProps } from "@/types/ui/ui.types";

export function Segmented<Value extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedProps<Value>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex rounded-xl bg-muted p-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={joinClassNames(
            "min-h-9 flex-1 rounded-lg px-2 text-sm font-medium transition-colors",
            option.value === value
              ? "bg-surface text-foreground shadow-sm dark:bg-border"
              : "text-secondary hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
