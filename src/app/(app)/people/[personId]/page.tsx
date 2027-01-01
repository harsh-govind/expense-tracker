import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PersonDetail } from "@/components/person/person-detail";
import { todayKey } from "@/lib/date/date";
import { getAccounts } from "@/services/account/account.service";
import { requireUser } from "@/services/auth/session.service";
import { getPeople, getPersonHistory } from "@/services/person/person.service";
import type { PersonPageProps } from "@/types/person/person.types";

export const metadata: Metadata = {
  title: "Person",
};

export default async function PersonPage({ params }: PersonPageProps) {
  const [{ personId }, user] = await Promise.all([params, requireUser()]);
  const [people, history, accounts] = await Promise.all([
    getPeople(user.id),
    getPersonHistory(user.id, personId),
    getAccounts(user.id),
  ]);
  const person = people.find(({ id }) => id === personId);

  if (!person) {
    notFound();
  }

  return (
    <PersonDetail
      person={person}
      history={history}
      accounts={accounts.filter((account) => !account.isArchived)}
      today={todayKey()}
    />
  );
}
