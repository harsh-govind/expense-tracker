import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntryForm } from "@/components/entry/entry-form";
import { requireUser } from "@/services/auth/session.service";
import { getEntryFormOptions } from "@/services/entry/entry.service";
import { getRecurring } from "@/services/recurring/recurring.service";
import type { RecurringFormPageProps } from "@/types/recurring/recurring.types";

export const metadata: Metadata = {
  title: "Edit recurring",
};

export default async function EditRecurringPage({
  params,
}: RecurringFormPageProps) {
  const [{ recurringId }, user] = await Promise.all([params, requireUser()]);
  const recurring = (await getRecurring(user.id)).find(
    ({ id }) => id === recurringId,
  );

  if (!recurring) {
    notFound();
  }

  const entry = {
    ...recurring.template,
    id: recurring.id,
    date: recurring.startsOn,
    time: null,
    attachments: [],
    refundOf: null,
    refunds: [],
  };

  return (
    <EntryForm
      entry={entry}
      options={await getEntryFormOptions(user.id, entry)}
      recurring={recurring}
      isRecurring
    />
  );
}
