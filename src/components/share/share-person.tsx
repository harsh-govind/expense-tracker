"use client";

import { Button, buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CopyField } from "@/components/ui/copy-field";
import { useAction } from "@/hooks/ui/use-action";
import { formatMoney } from "@/lib/money/money";
import {
  sharePersonAction,
  stopSharingAction,
} from "@/lib/share/share-actions";
import type { SharePersonProps } from "@/types/share/share.types";

function getMessage(name: string, balance: number, url: string) {
  const amount = formatMoney(Math.abs(balance));
  const summary =
    balance > 0
      ? `you owe me ${amount}`
      : balance < 0
        ? `I owe you ${amount}`
        : "we're all settled";
  return `Hi ${name}, ${summary}. Here's how it adds up: ${url}`;
}

export function SharePerson({
  personId,
  name,
  balance,
  url,
}: SharePersonProps) {
  const { isPending, run, confirmation } = useAction();

  return (
    <Card title="Share this balance">
      {url ? (
        <div className="grid grid-cols-1 gap-3">
          <CopyField label="Link" value={url} />
          <div className="grid grid-cols-2 gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(getMessage(name, balance, url))}`}
              target="_blank"
              rel="noreferrer"
              className={buttonClassName()}
            >
              WhatsApp
            </a>
            <Button
              variant="secondary"
              disabled={isPending}
              onClick={() =>
                run(
                  () => stopSharingAction(personId),
                  undefined,
                  "Stop sharing? The link stops working for everyone who has it.",
                  "Stop",
                )
              }
            >
              Stop sharing
            </Button>
          </div>
          <p className="text-[13px] text-subtle">
            Anyone with the link sees the balance, titles, dates and amounts you
            share with {name}. Nothing else.
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          <p className="text-sm text-secondary">
            Send {name} a link that shows what&apos;s owed and why. They
            don&apos;t need an account.
          </p>
          <Button
            variant="secondary"
            isPending={isPending}
            onClick={() => run(() => sharePersonAction(personId))}
          >
            Create link
          </Button>
        </div>
      )}
      <ConfirmDialog {...confirmation} />
    </Card>
  );
}
