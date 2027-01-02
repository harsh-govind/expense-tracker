"use client";

import Link from "next/link";
import { useState } from "react";

import { HistoryLink } from "@/components/history/history-link";
import { Icon } from "@/components/icon/icon";
import { PageHeader } from "@/components/layout/page-header";
import { Money, MoneyText } from "@/components/money/money";
import { PersonAvatar } from "@/components/person/person-avatar";
import { PersonForm } from "@/components/person/person-form";
import { SettleForm } from "@/components/person/settle-form";
import { SharePerson } from "@/components/share/share-person";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PlainButton } from "@/components/ui/plain-button";
import { Sheet } from "@/components/ui/sheet";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { useAction } from "@/hooks/ui/use-action";
import { formatDay } from "@/lib/date/date";
import { removeSettlementAction } from "@/lib/person/person-actions";
import type {
  PersonDetailProps,
  PersonHistoryItem,
} from "@/types/person/person.types";

export function PersonDetail({
  person,
  history,
  shareUrl,
  accounts,
  today,
}: PersonDetailProps) {
  const { isPending, run, confirmation } = useAction();
  const [settlement, setSettlement] = useState<PersonHistoryItem | null>(null);
  const [sheet, setSheet] = useState<"edit" | "settle" | null>(null);

  function renderItem(item: PersonHistoryItem) {
    return (
      <>
        <span className="grid min-w-0 flex-1">
          <span className="truncate text-[15px] font-medium">{item.title}</span>
          <span className="truncate text-[13px] text-subtle">
            {formatDay(item.date, today)} · <MoneyText text={item.detail} />
          </span>
        </span>
        <span
          className={`shrink-0 text-[15px] font-medium tabular-nums ${item.change >= 0 ? "text-positive" : "text-negative"}`}
        >
          {item.change >= 0 ? "+" : "−"}
          <Money amount={Math.abs(item.change)} />
        </span>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={person.name}
        backHref={APP_ROUTES.people}
        action={
          <Button variant="ghost" onClick={() => setSheet("edit")}>
            Edit
          </Button>
        }
      />
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <PersonAvatar name={person.name} tone={person.tone} />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-secondary">
              {person.balance > 0
                ? "Owes you"
                : person.balance < 0
                  ? "You owe"
                  : "All settled"}
            </p>
            <p className="text-2xl font-semibold tracking-tight">
              <Money amount={Math.abs(person.balance)} />
            </p>
          </div>
          <Button
            onClick={() => {
              setSettlement(null);
              setSheet("settle");
            }}
          >
            Settle up
          </Button>
        </div>
      </Card>
      <Card title="History">
        {history.length ? (
          <ul className="-my-1 divide-y">
            {history.map((item) => (
              <li key={item.id}>
                {item.kind !== "settlement" ? (
                  <Link
                    href={`/entries/${item.id}`}
                    className="flex items-center gap-3 py-3"
                  >
                    {renderItem(item)}
                  </Link>
                ) : (
                  <div className="flex items-center gap-3">
                    <PlainButton
                      aria-label={`Edit: ${item.title}`}
                      onClick={() => {
                        setSettlement(item);
                        setSheet("settle");
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left"
                    >
                      {renderItem(item)}
                    </PlainButton>
                    <PlainButton
                      aria-label="Delete this settlement"
                      disabled={isPending}
                      onClick={() =>
                        run(
                          () => removeSettlementAction(item.id),
                          undefined,
                          "Delete this settlement?",
                        )
                      }
                      className="-my-2 -mr-2 flex size-11 items-center justify-center rounded-full text-subtle hover:bg-muted"
                    >
                      <Icon name="trash" className="size-4.5" />
                    </PlainButton>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="Nothing shared yet"
            description={`Split an expense with ${person.name} and it shows up here.`}
          />
        )}
      </Card>
      <SharePerson
        personId={person.id}
        name={person.name}
        balance={person.balance}
        url={shareUrl}
      />
      <HistoryLink itemId={person.id} />
      <Sheet
        title={
          sheet !== "settle"
            ? "Edit person"
            : settlement
              ? "Edit settlement"
              : "Settle up"
        }
        isOpen={sheet !== null}
        onClose={() => setSheet(null)}
      >
        {sheet === "settle" ? (
          <SettleForm
            settlement={settlement}
            person={person}
            accounts={accounts}
            today={today}
            onDone={() => setSheet(null)}
          />
        ) : (
          <PersonForm person={person} onDone={() => setSheet(null)} />
        )}
      </Sheet>
      <ConfirmDialog {...confirmation} />
    </>
  );
}
