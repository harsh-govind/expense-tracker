"use client";

import Link from "next/link";
import { useState } from "react";

import { Icon } from "@/components/icon/icon";
import { PageHeader } from "@/components/layout/page-header";
import { Money } from "@/components/money/money";
import { PersonAvatar } from "@/components/person/person-avatar";
import { PersonBalance } from "@/components/person/person-balance";
import { PersonForm } from "@/components/person/person-form";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { Sheet } from "@/components/ui/sheet";
import { APP_ROUTES } from "@/constants/app/app.constants";
import type { PeopleManagerProps } from "@/types/person/person.types";

export function PeopleManager({ people }: PeopleManagerProps) {
  const [isAdding, setIsAdding] = useState(false);
  const owed = people.reduce(
    (total, { balance }) => total + Math.max(0, balance),
    0,
  );
  const owing = people.reduce(
    (total, { balance }) => total + Math.max(0, -balance),
    0,
  );

  return (
    <>
      <PageHeader
        title="People"
        action={
          <Button variant="secondary" onClick={() => setIsAdding(true)}>
            <Icon name="plus" />
            Add
          </Button>
        }
      />
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <p className="text-sm text-secondary">You get back</p>
          <p className="text-xl font-semibold text-positive">
            <Money amount={owed} />
          </p>
        </Card>
        <Card>
          <p className="text-sm text-secondary">You owe</p>
          <p className="text-xl font-semibold text-negative">
            <Money amount={owing} />
          </p>
        </Card>
      </div>
      <Card>
        {people.length ? (
          <ul className="-my-1 divide-y">
            {people.map((person) => (
              <li key={person.id}>
                <Link
                  href={`${APP_ROUTES.people}/${person.id}`}
                  className="flex items-center gap-3 py-3"
                >
                  <PersonAvatar name={person.name} tone={person.tone} />
                  <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
                    {person.name}
                  </span>
                  <PersonBalance balance={person.balance} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="Nobody here yet"
            description="Add the people you share costs with. They don't need an account."
          />
        )}
      </Card>
      <Sheet
        title="Add person"
        isOpen={isAdding}
        onClose={() => setIsAdding(false)}
      >
        <PersonForm person={null} onDone={() => setIsAdding(false)} />
      </Sheet>
    </>
  );
}
