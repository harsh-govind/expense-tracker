import Link from "next/link";

import { IconTile } from "@/components/icon/icon-tile";
import { Money } from "@/components/money/money";
import { buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { formatDate, formatUpcoming } from "@/lib/date/date";
import type { CardBillsProps } from "@/types/account/account.types";

function showDay(date: string) {
  return formatDate(date, { day: "numeric", month: "short" });
}

export function CardBills({ cycles, today }: CardBillsProps) {
  return cycles.length ? (
    <Card title="Card bills">
      <ul className="-my-1 divide-y">
        {cycles.map((cycle) => (
          <li key={cycle.accountId} className="grid gap-2 py-3">
            <div className="flex items-center gap-3">
              <IconTile name="card" tone={cycle.tone} />
              <span className="grid min-w-0 flex-1">
                <span className="truncate text-[15px] font-medium">
                  {cycle.name}
                </span>
                <span
                  className={`text-[13px] ${cycle.remaining && cycle.dueOn < today ? "text-negative" : "text-subtle"}`}
                >
                  {cycle.remaining
                    ? `Due: ${formatUpcoming(cycle.dueOn, today)}`
                    : cycle.statementDue
                      ? "Paid"
                      : "Nothing due"}
                </span>
              </span>
              <span className="text-[15px] font-medium tabular-nums">
                <Money amount={cycle.remaining} />
              </span>
              {cycle.remaining ? (
                <Link
                  href={`${APP_ROUTES.add}?type=TRANSFER&to=${cycle.accountId}&amount=${cycle.remaining}`}
                  className={buttonClassName("secondary")}
                >
                  Pay
                </Link>
              ) : null}
            </div>
            <p className="text-[13px] text-subtle">
              {showDay(cycle.statementOn)} statement:{" "}
              <Money amount={cycle.statementDue} />. Spent since:{" "}
              <Money amount={cycle.spentSince} />. Next statement:{" "}
              {showDay(cycle.nextStatementOn)}.
            </p>
          </li>
        ))}
      </ul>
    </Card>
  ) : null;
}
