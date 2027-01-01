"use client";

import { Form } from "@base-ui/react/form";
import { type FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Input } from "@/components/ui/field";
import { TAG_NAME_LENGTH } from "@/constants/category/category.constants";
import { useAction } from "@/hooks/ui/use-action";
import {
  removeTagAction,
  renameTagAction,
} from "@/lib/category/category-actions";
import { parseTagName } from "@/lib/entry/entry-input";
import type { TagFormProps } from "@/types/category/category.types";

export function TagForm({ tag, tags, onDone }: TagFormProps) {
  const { isPending, run, confirmation } = useAction();
  const [name, setName] = useState(tag.name);
  const next = parseTagName(name);
  const isMerge = tags.some(
    (other) => other.id !== tag.id && other.name === next,
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run(
      () => renameTagAction(tag.id, name),
      onDone,
      isMerge
        ? `Merge #${tag.name} into #${next}? This can't be undone.`
        : undefined,
      "Merge",
    );
  }

  return (
    <Form onSubmit={handleSubmit} className="grid gap-4">
      <Field
        label="Name"
        hint={
          isMerge
            ? `#${next} already exists, so the two become one.`
            : "Changes it on every entry, budget and recurring entry."
        }
      >
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={TAG_NAME_LENGTH}
          autoCapitalize="none"
          autoComplete="off"
          required
        />
      </Field>
      <Button type="submit" isPending={isPending} disabled={!next}>
        {isMerge ? "Merge tags" : "Save"}
      </Button>
      <Button
        variant="danger"
        disabled={isPending}
        onClick={() =>
          run(
            () => removeTagAction(tag.id),
            onDone,
            `Remove #${tag.name} from every entry?`,
          )
        }
      >
        Delete tag
      </Button>
      <ConfirmDialog {...confirmation} />
    </Form>
  );
}
