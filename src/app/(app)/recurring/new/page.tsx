import type { Metadata } from "next";

import { EntryForm } from "@/components/entry/entry-form";
import { requireUser } from "@/services/auth/session.service";
import { getEntryFormOptions } from "@/services/entry/entry.service";

export const metadata: Metadata = {
  title: "Add recurring",
};

export default async function NewRecurringPage() {
  const user = await requireUser();

  return (
    <EntryForm
      entry={null}
      options={await getEntryFormOptions(user.id)}
      isRecurring
    />
  );
}
