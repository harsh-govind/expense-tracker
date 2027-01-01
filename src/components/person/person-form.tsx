"use client";

import { Form } from "@base-ui/react/form";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { TonePicker } from "@/components/icon/icon-picker";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { PERSON_NAME_LENGTH } from "@/constants/person/person.constants";
import { useAction } from "@/hooks/ui/use-action";
import {
  createPersonAction,
  removePersonAction,
  updatePersonAction,
} from "@/lib/person/person-actions";
import type { PersonFormProps } from "@/types/person/person.types";

export function PersonForm({ person, onDone }: PersonFormProps) {
  const router = useRouter();
  const { isPending, run } = useAction();
  const [tone, setTone] = useState(person?.tone ?? "violet");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = { name: new FormData(event.currentTarget).get("name"), tone };
    run(
      () =>
        person
          ? updatePersonAction(person.id, input)
          : createPersonAction(input),
      onDone,
    );
  }

  return (
    <Form onSubmit={handleSubmit} className="grid gap-4">
      <Field label="Name">
        <Input
          name="name"
          defaultValue={person?.name}
          maxLength={PERSON_NAME_LENGTH}
          required
        />
      </Field>
      <TonePicker value={tone} onChange={setTone} />
      <Button type="submit" isPending={isPending}>
        {person ? "Save" : "Add person"}
      </Button>
      {person ? (
        <Button
          variant="danger"
          disabled={isPending}
          onClick={() =>
            run(
              () => removePersonAction(person.id),
              () => router.replace(APP_ROUTES.people),
            )
          }
        >
          Remove person
        </Button>
      ) : null}
    </Form>
  );
}
