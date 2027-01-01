import { joinClassNames } from "@/lib/styles/class-names";
import type { ChipProps } from "@/types/ui/ui.types";

export function Chip({
  isSelected = false,
  className,
  children,
  ...props
}: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      className={joinClassNames(
        "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors",
        isSelected
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-surface text-secondary hover:bg-muted",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
