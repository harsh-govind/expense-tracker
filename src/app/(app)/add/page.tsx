import type { Metadata } from "next";

import { EntryForm } from "@/components/entry/entry-form";
import { parseEntryPrefill } from "@/lib/entry/entry-input";
import { requireUser } from "@/services/auth/session.service";
import { getEntryFormOptions } from "@/services/entry/entry.service";
import type { ActivityPageProps } from "@/types/entry/entry.types";

export const metadata: Metadata = {
  title: "Add",
};

export default async function AddPage({ searchParams }: ActivityPageProps) {
  const [params, user] = await Promise.all([searchParams, requireUser()]);

  return (
    <EntryForm
      entry={null}
      options={await getEntryFormOptions(user.id)}
      prefill={parseEntryPrefill(params)}
    />
  );
}
