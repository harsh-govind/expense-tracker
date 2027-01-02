import Link from "next/link";

import { Icon } from "@/components/icon/icon";
import { Money } from "@/components/money/money";
import { Card } from "@/components/ui/card";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { formatDate } from "@/lib/date/date";
import type { RefundListProps } from "@/types/entry/entry.types";

export function RefundList({ entry }: RefundListProps) {
  const { id, amount, refunds, splitMode } = entry;
  const refunded = refunds.reduce((total, refund) => total + refund.amount, 0);
  const addHref = `${APP_ROUTES.add}?refund=${id}`;

  if (!refunds.length) {
    return (
      <Link
        href={addHref}
        className="flex min-h-13 items-center justify-between rounded-2xl border bg-surface px-4 text-[15px] font-medium hover:bg-muted"
      >
        Add a refund
        <Icon name="next" className="size-4 text-subtle" />
      </Link>
    );
  }

  return (
    <Card
      title="Refunds"
      action={
        refunded < amount ? (
          <Link
            href={addHref}
            className="-my-2 flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
          >
            Add another
          </Link>
        ) : null
      }
    >
      <ul className="-my-1">
        {refunds.map((refund) => (
          <li key={refund.id}>
            <Link
              href={`/entries/${refund.id}`}
              className="-mx-2 flex min-h-11 items-center gap-3 rounded-xl px-2 py-1 hover:bg-muted"
            >
              <span className="grid min-w-0 flex-1">
                <span className="truncate text-[15px] font-medium">
                  {refund.title}
                </span>
                <span className="text-[13px] text-subtle">
                  {formatDate(refund.date, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </span>
              <span className="shrink-0 text-[15px] font-medium text-positive tabular-nums">
                +<Money amount={refund.amount} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[13px] text-subtle">
        {refunded >= amount ? (
          "Fully refunded."
        ) : (
          <>
            <Money amount={refunded} /> of <Money amount={amount} /> refunded.
          </>
        )}
        {splitMode
          ? " Everyone's share goes down by their part, including what they owe."
          : ""}
      </p>
    </Card>
  );
}
