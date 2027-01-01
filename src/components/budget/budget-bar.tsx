import { joinClassNames } from "@/lib/styles/class-names";
import type { BudgetBarProps, BudgetStatus } from "@/types/budget/budget.types";

const STATUS_CLASSES: Record<BudgetStatus, string> = {
  ok: "bg-series-1",
  near: "bg-(--tone-yellow)",
  over: "bg-negative",
};

export function BudgetBar({ progress, elapsed = null }: BudgetBarProps) {
  const { percent, status, spent } = progress;

  return (
    <span
      role="img"
      aria-label={`${percent}% used`}
      className="relative block h-2 rounded-full bg-muted"
    >
      <span
        style={{ width: `${Math.min(percent, 100)}%` }}
        className={joinClassNames(
          "block h-full rounded-full",
          spent > 0 && "min-w-2",
          STATUS_CLASSES[status],
        )}
      />
      {elapsed !== null && elapsed > 0 && elapsed < 1 ? (
        <span
          style={{ left: `${elapsed * 100}%` }}
          className="absolute -top-1 h-4 w-0.5 -translate-x-1/2 rounded-full bg-foreground"
        />
      ) : null}
    </span>
  );
}
