import type { Metadata } from "next";

import { PeopleManager } from "@/components/person/people-manager";
import { requireUser } from "@/services/auth/session.service";
import { getPeople } from "@/services/person/person.service";

export const metadata: Metadata = {
  title: "People",
};

export default async function PeoplePage() {
  const user = await requireUser();

  return <PeopleManager people={await getPeople(user.id)} />;
}
