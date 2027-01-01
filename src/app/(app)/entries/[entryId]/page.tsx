import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntryForm } from "@/components/entry/entry-form";
import { requireUser } from "@/services/auth/session.service";
import {
  getEntryDraft,
  getEntryFormOptions,
} from "@/services/entry/entry.service";
import type { EntryPageProps } from "@/types/entry/entry.types";

export const metadata: Metadata = {
  title: "Edit",
};

export default async function EntryPage({ params }: EntryPageProps) {
  const [{ entryId }, user] = await Promise.all([params, requireUser()]);
  const entry = await getEntryDraft(user.id, entryId);

  if (!entry) {
    notFound();
  }

  return (
    <EntryForm
      entry={entry}
      options={await getEntryFormOptions(user.id, entry)}
    />
  );
}
