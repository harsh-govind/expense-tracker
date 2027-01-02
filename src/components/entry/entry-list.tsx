import Link from "next/link";

import { IconTile } from "@/components/icon/icon-tile";
import { Money } from "@/components/money/money";
import { formatClock, formatDay } from "@/lib/date/date";
import type {
  EntryListProps,
  EntryRowProps,
  EntryView,
} from "@/types/entry/entry.types";

function groupByDay(entries: EntryView[]) {
  const days = new Map<string, EntryView[]>();

  for (const entry of entries) {
    days.set(entry.date, [...(days.get(entry.date) ?? []), entry]);
  }

  return Array.from(days, ([date, items]) => ({
    date,
    items,
    spent: items
      .filter(({ type, isRecord }) => type === "EXPENSE" && !isRecord)
      .reduce((total, { myShare, refunded }) => total + myShare - refunded, 0),
  }));
}

function EntryRow({ entry, day }: EntryRowProps) {
  return (
    <li>
      <Link
        href={`/entries/${entry.id}`}
        className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-muted"
      >
        <IconTile name={entry.icon} tone={entry.tone} />
        <span className="grid min-w-0 flex-1">
          <span className="truncate text-[15px] font-medium">
            {entry.title}
          </span>
          <span className="truncate text-[13px] text-subtle">
            {[
              day,
              entry.time ? formatClock(entry.time) : "",
              entry.isRecord ? "Just a record" : "",
              entry.detail,
              ...entry.tags.map((tag) => `#${tag}`),
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
        <span className="grid shrink-0 justify-items-end">
          <span
            className={`text-[15px] font-medium tabular-nums ${entry.isRecord ? "text-subtle" : entry.type === "INCOME" ? "text-positive" : ""}`}
          >
            {entry.type === "INCOME" ? "+" : ""}
            <Money amount={entry.myShare} />
          </span>
          {entry.myShare === entry.amount ? null : (
            <span className="text-[13px] text-subtle tabular-nums">
              of <Money amount={entry.amount} />
            </span>
          )}
          {entry.refunded ? (
            <span className="text-[13px] text-positive tabular-nums">
              {entry.refunded === entry.myShare ? (
                "Refunded"
              ) : (
                <>
                  <Money amount={entry.refunded} /> refunded
                </>
              )}
            </span>
          ) : null}
        </span>
      </Link>
    </li>
  );
}

export function EntryList({ entries, today, isFlat }: EntryListProps) {
  if (isFlat) {
    return (
      <ul className="-my-2">
        {entries.map((entry) => (
          <EntryRow
            key={entry.id}
            entry={entry}
            day={formatDay(entry.date, today)}
          />
        ))}
      </ul>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5">
      {groupByDay(entries).map(({ date, items, spent }) => (
        <section key={date}>
          <div className="flex justify-between text-[13px] font-medium text-subtle">
            <h3>{formatDay(date, today)}</h3>
            {spent ? (
              <span className="tabular-nums">
                <Money amount={spent} />
              </span>
            ) : null}
          </div>
          <ul className="mt-1">
            {items.map((entry) => (
              <EntryRow key={entry.id} entry={entry} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
