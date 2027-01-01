import Link from "next/link";

import { BudgetBar } from "@/components/budget/budget-bar";
import { IconTile } from "@/components/icon/icon-tile";
import { Money, MoneyText } from "@/components/money/money";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { formatDate } from "@/lib/date/date";
import { formatMoney } from "@/lib/money/money";
import type { BudgetRowProps, BudgetView } from "@/types/budget/budget.types";

function getNote({ state, startsOn, isPaused, current, pace }: BudgetView) {
  if (state === "upcoming") {
    return `Starts ${formatDate(startsOn, { day: "numeric", month: "short", year: "numeric" })}`;
  }

  if (state === "ended") {
    return "Ended";
  }

  if (isPaused) {
    return "Paused";
  }

  const days = pace.daysLeft === 1 ? "last day" : `${pace.daysLeft} days left`;
  return current.left > 0
    ? `${formatMoney(pace.perDay)} a day, ${days}`
    : `${current.percent}% used, ${days}`;
}

export function BudgetRow({ budget }: BudgetRowProps) {
  const { id, name, scope, icon, tone, current, pace, state } = budget;

  return (
    <Link
      href={`${APP_ROUTES.budgets}/${id}`}
      className="-mx-2 flex items-start gap-3 rounded-xl px-2 py-3 hover:bg-muted"
    >
      <IconTile name={icon} tone={tone} />
      <span className="grid min-w-0 flex-1 gap-2">
        <span className="flex items-start justify-between gap-3">
          <span className="grid min-w-0">
            <span className="truncate text-[15px] font-medium">{name}</span>
            <span className="truncate text-[13px] text-subtle">
              {scope === name ? current.label : `${scope} · ${current.label}`}
            </span>
          </span>
          <span
            className={`shrink-0 text-[15px] font-medium tabular-nums ${current.status === "over" ? "text-negative" : ""}`}
          >
            <Money amount={Math.abs(current.left)} />{" "}
            {current.left < 0 ? "over" : "left"}
          </span>
        </span>
        <BudgetBar
          progress={current}
          elapsed={state === "active" ? pace.elapsed : null}
        />
        <span className="flex flex-wrap justify-between gap-x-3 text-[13px] text-subtle tabular-nums">
          <span>
            <Money amount={current.spent} /> of{" "}
            <Money amount={current.available} />
          </span>
          <span>
            <MoneyText text={getNote(budget)} />
          </span>
        </span>
      </span>
    </Link>
  );
}
