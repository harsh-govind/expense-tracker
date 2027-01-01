"use client";

import { useState } from "react";

import { ChartTable } from "@/components/analytics/chart-table";
import { Money, MoneyText } from "@/components/money/money";
import { PlainButton } from "@/components/ui/plain-button";
import { useAmountsHidden } from "@/hooks/money/use-amounts-hidden";
import { getChartMax } from "@/lib/analytics/chart-scale";
import { formatCompactMoney, formatMoney } from "@/lib/money/money";
import { joinClassNames } from "@/lib/styles/class-names";
import type { FlowChartProps } from "@/types/analytics/analytics.types";

const SERIES = [
  { key: "income", label: "Income", className: "bg-series-1" },
  { key: "spent", label: "Spent", className: "bg-series-2" },
] as const;

export function FlowChart({ points }: FlowChartProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const isHidden = useAmountsHidden();
  const max = getChartMax(
    points.flatMap(({ income, spent }) => [income, spent]),
  );
  const active = points.find(({ key }) => key === activeKey);

  return (
    <div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-secondary">
        {SERIES.map(({ key, label, className }) => (
          <span key={key} className="flex items-center gap-1.5">
            <span className={`size-2.5 rounded-sm ${className}`} />
            {label}
            {active ? (
              <span className="text-foreground tabular-nums">
                <Money amount={active[key]} />
              </span>
            ) : null}
          </span>
        ))}
        {active ? <span>{active.label}</span> : null}
      </div>
      <div
        role="group"
        aria-label="Income and spending by month"
        onMouseLeave={() => setActiveKey(null)}
        className="relative mt-5 flex h-40 items-end border-b pr-11"
      >
        {[1, 0.5].map((level) => (
          <span
            key={level}
            aria-hidden="true"
            style={{ bottom: `${level * 100}%` }}
            className="pointer-events-none absolute inset-x-0 border-t"
          >
            <span className="absolute top-0.5 right-0 text-[11px] text-subtle">
              <MoneyText text={formatCompactMoney(max * level)} />
            </span>
          </span>
        ))}
        {points.map((point) => (
          <PlainButton
            key={point.key}
            aria-label={
              isHidden
                ? point.label
                : `${point.label}: income ${formatMoney(point.income)}, spent ${formatMoney(point.spent)}`
            }
            onMouseEnter={() => setActiveKey(point.key)}
            onFocus={() => setActiveKey(point.key)}
            onClick={() => setActiveKey(point.key)}
            className={joinClassNames(
              "relative flex h-full min-w-0 flex-1 items-end justify-center gap-0.5 px-1 transition-opacity",
              activeKey && activeKey !== point.key && "opacity-45",
            )}
          >
            {SERIES.map(({ key, className }) => (
              <span
                key={key}
                style={{ height: `${(point[key] / max) * 100}%` }}
                className={joinClassNames(
                  "w-full max-w-5 rounded-t",
                  className,
                  point[key] > 0 && "min-h-0.5",
                )}
              />
            ))}
          </PlainButton>
        ))}
      </div>
      <div
        aria-hidden="true"
        className="mt-1.5 flex pr-11 text-[11px] text-subtle"
      >
        {points.map(({ key, axisLabel }) => (
          <span key={key} className="min-w-0 flex-1 text-center">
            {axisLabel}
          </span>
        ))}
      </div>
      <ChartTable
        columns={["Month", "Income", "Spent"]}
        rows={points.map(({ key, label, income, spent }) => ({
          key,
          cells: [label, formatMoney(income), formatMoney(spent)],
        }))}
      />
    </div>
  );
}
