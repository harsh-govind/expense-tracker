"use client";

import { Collapsible } from "@base-ui/react/collapsible";
import Link from "next/link";
import { toast } from "sonner";

import { HistoryDiff } from "@/components/history/history-diff";
import { HistoryRail } from "@/components/history/history-rail";
import { Icon } from "@/components/icon/icon";
import { MoneyText } from "@/components/money/money";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PlainButton } from "@/components/ui/plain-button";
import { APP_ROUTES } from "@/constants/app/app.constants";
import {
  HISTORY_ACTIONS,
  HISTORY_AREAS,
} from "@/constants/history/history.constants";
import { useAction } from "@/hooks/ui/use-action";
import { formatTime } from "@/lib/date/date";
import { restoreEventAction } from "@/lib/history/history-actions";
import { countLines } from "@/lib/history/history-diff";
import type {
  HistoryEventView,
  HistoryRowProps,
} from "@/types/history/history.types";

const ITEM_ROUTES = {
  ENTRY: "/entries",
  BUDGET: APP_ROUTES.budgets,
  RECURRING: APP_ROUTES.recurring,
  GOAL: APP_ROUTES.goals,
  PERSON: APP_ROUTES.people,
} as const;

function getItemHref({ area, itemId, action }: HistoryEventView) {
  return itemId && action !== "DELETE" && area in ITEM_ROUTES
    ? `${ITEM_ROUTES[area as keyof typeof ITEM_ROUTES]}/${itemId}`
    : null;
}

export function HistoryRow(props: HistoryRowProps) {
  const { event } = props;
  const { action, area, title, changes, itemId, device, ipAddress } = event;
  const { isPending, run, confirmation } = useAction();

  function restore() {
    run(
      () => restoreEventAction(event.id),
      () => toast.success("Restored"),
      action === "DELETE"
        ? undefined
        : "Put this back to how it was before this change? Later changes to it are replaced too.",
      "Go back",
    );
  }

  const { verb } = HISTORY_ACTIONS[action];
  const { added, removed } = countLines(changes);
  const href = getItemHref(event);
  const facts = [
    `#${event.id.slice(-7)}`,
    device,
    ipAddress ? `IP ${ipAddress}` : null,
  ].filter(Boolean);

  return (
    <li className="relative pl-11">
      <HistoryRail {...props} />
      <Collapsible.Root>
        <Collapsible.Trigger className="group flex min-h-16 w-full items-center gap-3 py-2 text-left">
          <span className="grid min-w-0 flex-1">
            <span className="truncate text-[15px] font-medium">
              {verb ? (
                <span className="text-secondary">
                  {verb} {HISTORY_AREAS[area].noun}{" "}
                </span>
              ) : null}
              <MoneyText text={title} />
            </span>
            <span className="truncate text-[13px] text-subtle">
              {formatTime(event.createdAt)} ·{" "}
              {event.isConnected ? event.source : (device ?? event.source)}
            </span>
          </span>
          {changes.length ? (
            <span className="flex shrink-0 gap-1.5 font-mono text-[13px] tabular-nums">
              {added ? <span className="text-positive">+{added}</span> : null}
              {removed ? (
                <span className="text-negative">−{removed}</span>
              ) : null}
            </span>
          ) : null}
          <Icon
            name="next"
            className="size-4 text-subtle transition-transform group-data-panel-open:rotate-90"
          />
        </Collapsible.Trigger>
        <Collapsible.Panel className="grid grid-cols-1 gap-3 pb-4">
          {changes.length ? <HistoryDiff changes={changes} /> : null}
          <p className="text-[13px] wrap-anywhere text-subtle">
            {facts.join(" · ")}
          </p>
          {itemId ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-medium text-secondary">
              {href ? (
                <Link href={href} className="underline underline-offset-4">
                  Open
                </Link>
              ) : null}
              <Link
                href={`${APP_ROUTES.history}?item=${itemId}`}
                className="underline underline-offset-4"
              >
                All changes to this {HISTORY_AREAS[area].noun}
              </Link>
              {event.canRestore ? (
                <PlainButton
                  disabled={isPending}
                  onClick={restore}
                  className="text-foreground underline underline-offset-4"
                >
                  {action === "DELETE" ? "Restore" : "Go back to before this"}
                </PlainButton>
              ) : null}
            </div>
          ) : null}
        </Collapsible.Panel>
      </Collapsible.Root>
      <ConfirmDialog {...confirmation} />
    </li>
  );
}
