import type { GoalRowProps } from "@/types/goal/goal.types";

export function GoalBar({ goal }: GoalRowProps) {
  const { percent, saved } = goal;

  return (
    <span
      role="img"
      aria-label={`${percent}% saved`}
      className="block h-2 rounded-full bg-muted"
    >
      <span
        style={{ width: `${Math.min(percent, 100)}%` }}
        className={`block h-full rounded-full ${saved > 0 ? "min-w-2" : ""} ${percent >= 100 ? "bg-positive" : "bg-series-1"}`}
      />
    </span>
  );
}
