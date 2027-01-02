import type { Metadata } from "next";

import { EntryForm } from "@/components/entry/entry-form";
import { parseEntryPrefill } from "@/lib/entry/entry-input";
import { parseId } from "@/lib/input/input";
import { requireUser } from "@/services/auth/session.service";
import { getEntryFormOptions } from "@/services/entry/entry.service";
import { getRefundTarget } from "@/services/entry/refund.service";
import type { ActivityPageProps } from "@/types/entry/entry.types";

export const metadata: Metadata = {
  title: "Add",
};

export default async function AddPage({ searchParams }: ActivityPageProps) {
  const [params, user] = await Promise.all([searchParams, requireUser()]);

  const prefill = parseEntryPrefill(params);
  const refundedId = parseId(params.refund);
  const refundOf = refundedId
    ? await getRefundTarget(user.id, refundedId)
    : null;

  return (
    <EntryForm
      entry={null}
      options={await getEntryFormOptions(user.id)}
      prefill={
        refundOf
          ? {
              type: "INCOME",
              amount: refundOf.left || null,
              toAccountId: null,
              refundOf,
            }
          : prefill
      }
    />
  );
}
