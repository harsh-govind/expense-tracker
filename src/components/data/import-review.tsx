"use client";

import { Money } from "@/components/money/money";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { formatDate } from "@/lib/date/date";
import type { ImportReviewProps } from "@/types/data/data.types";

export function ImportReview({
  rows,
  categories,
  onChange,
}: ImportReviewProps) {
  return (
    <ul className="divide-y">
      {rows.map((row, index) => (
        <li key={index} className="grid gap-2 py-3">
          <label className="flex cursor-pointer items-center gap-3">
            <Switch
              isOn={row.isPicked}
              onChange={(isPicked) => onChange(index, { isPicked })}
            />
            <span
              className={`grid min-w-0 flex-1 ${row.isPicked ? "" : "opacity-50"}`}
            >
              <span className="truncate text-[15px] font-medium">
                {row.title}
              </span>
              <span className="text-[13px] text-subtle">
                {formatDate(row.date, {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
                {row.isDuplicate ? " · Already added" : ""}
              </span>
            </span>
            <span
              className={`shrink-0 text-[15px] font-medium tabular-nums ${row.type === "INCOME" ? "text-positive" : ""}`}
            >
              {row.type === "INCOME" ? "+" : ""}
              <Money amount={row.amount} />
            </span>
          </label>
          {row.isPicked ? (
            <div className="pl-15">
              <Select
                aria-label={`Category for ${row.title}`}
                value={row.categoryId ?? ""}
                options={[
                  { value: "", label: "No category" },
                  ...categories
                    .filter(({ type }) => type === row.type)
                    .map(({ id, name }) => ({ value: id, label: name })),
                ]}
                onChange={(categoryId) =>
                  onChange(index, { categoryId: categoryId || null })
                }
              />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
