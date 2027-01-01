"use client";

import { useState } from "react";

import { ChartTable } from "@/components/analytics/chart-table";
import { Money, MoneyText } from "@/components/money/money";
import { PlainButton } from "@/components/ui/plain-button";
import { useAmountsHidden } from "@/hooks/money/use-amounts-hidden";
import { getChartMax } from "@/lib/analytics/chart-scale";
import { formatCompactMoney, formatMoney } from "@/lib/money/money";
import { joinClassNames } from "@/lib/styles/class-names";
import type { BarChartProps } from "@/types/analytics/analytics.types";

export function BarChart({ title, points }: BarChartProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const isHidden = useAmountsHidden();
  const max = getChartMax(points.map(({ value }) => value));
  const active = points.find(({ key }) => key === activeKey);
  const isDense = points.length > 12;

  return (
    <div>
      <p aria-live="polite" className="h-5 text-sm text-secondary tabular-nums">
        {active ? (
          <>
            {active.label}: <Money amount={active.value} />
          </>
        ) : (
          "Tap a bar for its amount"
        )}
      </p>
      <div
        role="group"
        aria-label={title}
        onMouseLeave={() => setActiveKey(null)}
        className="relative mt-3 flex h-40 items-end border-b pr-11"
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
        {points.map(({ key, label, value }) => (
          <PlainButton
            key={key}
            aria-label={isHidden ? label : `${label}: ${formatMoney(value)}`}
            onMouseEnter={() => setActiveKey(key)}
            onFocus={() => setActiveKey(key)}
            onClick={() => setActiveKey(key)}
            className="relative flex h-full min-w-0 flex-1 items-end justify-center px-px"
          >
            <span
              style={{ height: `${(value / max) * 100}%` }}
              className={joinClassNames(
                "w-full max-w-6 rounded-t bg-series-1 transition-opacity",
                value > 0 && "min-h-0.5",
                activeKey && activeKey !== key && "opacity-45",
              )}
            />
          </PlainButton>
        ))}
      </div>
      <div
        aria-hidden="true"
        className="mt-1.5 flex pr-11 text-[11px] text-subtle"
      >
        {points.map(({ key, axisLabel }, index) => (
          <span key={key} className="flex min-w-0 flex-1 justify-center">
            {!isDense || index % 5 === 0 ? axisLabel : ""}
          </span>
        ))}
      </div>
      <ChartTable
        columns={["When", "Spent"]}
        rows={points
          .filter(({ value }) => value > 0)
          .map(({ key, label, value }) => ({
            key,
            cells: [label, formatMoney(value)],
          }))}
      />
    </div>
  );
}
