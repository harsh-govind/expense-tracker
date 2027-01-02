import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Logo } from "@/components/brand/logo";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/date/date";
import { formatMoney } from "@/lib/money/money";
import { getSharedBalance } from "@/services/share/share.service";
import type { SharePageProps } from "@/types/share/share.types";

export const metadata: Metadata = {
  title: "Shared balance",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const dynamic = "force-dynamic";

export default async function SharePage({ params }: SharePageProps) {
  const shared = await getSharedBalance((await params).token);

  if (!shared) {
    notFound();
  }

  const { ownerName, personName, balance, history } = shared;

  return (
    <main className="mx-auto grid max-w-md grid-cols-1 gap-4 px-4 py-8">
      <Logo />
      <Card>
        <p className="text-sm text-secondary">
          {balance > 0
            ? `${personName}, you owe ${ownerName}`
            : balance < 0
              ? `${personName}, ${ownerName} owes you`
              : `${personName} and ${ownerName} are all settled`}
        </p>
        <p className="text-4xl font-semibold tracking-tight">
          {formatMoney(Math.abs(balance))}
        </p>
      </Card>
      {history.length ? (
        <Card title="How it adds up">
          <ul className="-my-1 divide-y">
            {history.map(({ id, kind, title, date, change }) => (
              <li key={id} className="flex items-center gap-3 py-3">
                <span className="grid min-w-0 flex-1">
                  <span className="text-[15px] font-medium wrap-anywhere">
                    {kind === "settlement"
                      ? change < 0
                        ? `You paid ${ownerName}`
                        : `${ownerName} paid you`
                      : title}
                  </span>
                  <span className="text-[13px] text-subtle">
                    {formatDate(date, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                    {kind === "entry"
                      ? change > 0
                        ? ` · ${ownerName} paid`
                        : " · You paid"
                      : kind === "refund"
                        ? ` · ${ownerName} got money back`
                        : ""}
                  </span>
                </span>
                <span
                  className={`shrink-0 text-[15px] font-medium tabular-nums ${change > 0 ? "text-negative" : "text-positive"}`}
                >
                  {change > 0 ? "+" : "−"}
                  {formatMoney(Math.abs(change))}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t pt-3 text-[13px] text-subtle">
            + adds to what you owe {ownerName}. − takes away from it.
          </p>
        </Card>
      ) : null}
    </main>
  );
}
