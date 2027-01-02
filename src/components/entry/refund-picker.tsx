"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Icon } from "@/components/icon/icon";
import { Money } from "@/components/money/money";
import { Input } from "@/components/ui/field";
import { PlainButton } from "@/components/ui/plain-button";
import { Sheet } from "@/components/ui/sheet";
import {
  REFUND_SEARCH_DELAY,
  SEARCH_LENGTH,
} from "@/constants/entry/entry.constants";
import { formatDate } from "@/lib/date/date";
import { findRefundTargetsAction } from "@/lib/entry/entry-actions";
import type {
  RefundPickerProps,
  RefundTarget,
} from "@/types/entry/entry.types";

function showDate(date: string) {
  return formatDate(date, { day: "numeric", month: "short", year: "numeric" });
}

export function RefundPicker({ value, refundId, onChange }: RefundPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RefundTarget[] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  function search(text: string, delay: number) {
    const ticket = latest.current + 1;
    latest.current = ticket;
    setQuery(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const found = await findRefundTargetsAction(text, refundId);

        if (latest.current === ticket) {
          setResults(found);
        }
      } catch {
        toast.error("Couldn't search. Check your connection and try again.");
      }
    }, delay);
  }

  return (
    <div className="flex min-h-13 items-center gap-1 rounded-2xl border bg-surface pr-2 pl-4">
      {value ? (
        <>
          <Link href={`/entries/${value.id}`} className="grid flex-1 py-2.5">
            <span className="text-[13px] text-subtle">Refund for</span>
            <span className="text-[15px] font-medium">{value.title}</span>
            <span className="text-[13px] text-subtle">
              {showDate(value.date)} · <Money amount={value.amount} />
              {value.left < value.amount ? (
                <>
                  , up to <Money amount={value.left} />
                </>
              ) : null}
            </span>
          </Link>
          <PlainButton
            aria-label="Unlink refund"
            onClick={() => onChange(null)}
            className="flex size-11 items-center justify-center rounded-full text-secondary hover:bg-muted"
          >
            <Icon name="close" />
          </PlainButton>
        </>
      ) : (
        <PlainButton
          onClick={() => {
            setIsOpen(true);
            search("", 0);
          }}
          className="flex min-h-13 flex-1 items-center justify-between pr-2 text-left text-[15px] font-medium"
        >
          Refund for an expense
          <Icon name="next" className="size-4 text-subtle" />
        </PlainButton>
      )}
      <Sheet
        title="Which expense was refunded?"
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <Input
          aria-label="Search expenses"
          placeholder="Search expenses"
          value={query}
          maxLength={SEARCH_LENGTH}
          autoComplete="off"
          onChange={(event) => search(event.target.value, REFUND_SEARCH_DELAY)}
        />
        {results?.length ? (
          <ul className="-my-1">
            {results.map((target) => (
              <li key={target.id}>
                <PlainButton
                  onClick={() => {
                    onChange(target);
                    setIsOpen(false);
                  }}
                  className="-mx-2 flex min-h-13 w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-muted"
                >
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate text-[15px] font-medium">
                      {target.title}
                    </span>
                    <span className="text-[13px] text-subtle">
                      {showDate(target.date)}
                    </span>
                  </span>
                  <span className="grid shrink-0 justify-items-end">
                    <span className="text-[15px] font-medium tabular-nums">
                      <Money amount={target.amount} />
                    </span>
                    {target.left < target.amount ? (
                      <span className="text-[13px] text-subtle tabular-nums">
                        <Money amount={target.left} /> left
                      </span>
                    ) : null}
                  </span>
                </PlainButton>
              </li>
            ))}
          </ul>
        ) : (
          <p role="status" className="py-6 text-center text-sm text-secondary">
            {results ? "No expenses found." : "Loading…"}
          </p>
        )}
      </Sheet>
    </div>
  );
}
