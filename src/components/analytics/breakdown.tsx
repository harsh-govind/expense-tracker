import Link from "next/link";

import { IconTile } from "@/components/icon/icon-tile";
import { Money } from "@/components/money/money";
import type {
  BreakdownItem,
  BreakdownProps,
} from "@/types/analytics/analytics.types";

export function Breakdown({ items }: BreakdownProps) {
  const total = items.reduce((sum, { value }) => sum + value, 0);
  const max = items[0]?.value ?? 1;

  function renderItem({ name, value, icon, tone }: BreakdownItem) {
    return (
      <>
        {icon && tone ? <IconTile name={icon} tone={tone} size="sm" /> : null}
        <span className="grid min-w-0 flex-1 gap-1.5">
          <span className="flex justify-between gap-3 text-[15px]">
            <span className="truncate font-medium">{name}</span>
            <span className="shrink-0 tabular-nums">
              <Money amount={value} />
              {icon ? (
                <span className="ml-2 inline-block w-9 text-right text-[13px] text-subtle">
                  {Math.round((value / total) * 100)}%
                </span>
              ) : null}
            </span>
          </span>
          <span className="h-1.5 rounded-full bg-muted">
            <span
              style={{ width: `${(value / max) * 100}%` }}
              className="block h-full min-w-1 rounded-full bg-series-1"
            />
          </span>
        </span>
      </>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-1">
      {items.map((item) => (
        <li key={item.id}>
          {item.href ? (
            <Link
              href={item.href}
              className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-muted"
            >
              {renderItem(item)}
            </Link>
          ) : (
            <div className="flex items-center gap-3 py-2">
              {renderItem(item)}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
