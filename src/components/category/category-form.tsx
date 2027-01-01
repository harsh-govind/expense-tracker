"use client";

import { Form } from "@base-ui/react/form";
import { type FormEvent, useState } from "react";

import { IconPicker, TonePicker } from "@/components/icon/icon-picker";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Input } from "@/components/ui/field";
import { CATEGORY_NAME_LENGTH } from "@/constants/category/category.constants";
import { useAction } from "@/hooks/ui/use-action";
import {
  removeCategoryAction,
  saveCategoryAction,
} from "@/lib/category/category-actions";
import { formatEntryCount } from "@/lib/entry/entry-count";
import type { CategoryFormProps } from "@/types/category/category.types";
import type { PickerIconName } from "@/types/icon/icon.types";

export function CategoryForm({
  category,
  type,
  entryCount = 0,
  onSaved,
  onDone,
}: CategoryFormProps) {
  const { isPending, run, confirmation } = useAction();
  const [icon, setIcon] = useState<PickerIconName>(category?.icon ?? "smile");
  const [tone, setTone] = useState(category?.tone ?? "blue");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get("name");
    run(async () => {
      const result = await saveCategoryAction(category?.id ?? null, {
        type,
        name,
        icon,
        tone,
      });

      if (result.ok) {
        onSaved?.(result.id);
      }

      return result;
    }, onDone);
  }

  return (
    <Form onSubmit={handleSubmit} className="grid gap-4">
      <Field label="Name">
        <Input
          name="name"
          defaultValue={category?.name}
          maxLength={CATEGORY_NAME_LENGTH}
          required
        />
      </Field>
      <TonePicker value={tone} onChange={setTone} />
      <IconPicker value={icon} tone={tone} onChange={setIcon} />
      <Button type="submit" isPending={isPending}>
        {category ? "Save" : "Add category"}
      </Button>
      {category ? (
        <Button
          variant="danger"
          disabled={isPending}
          onClick={() =>
            run(
              () => removeCategoryAction(category.id),
              onDone,
              entryCount
                ? `Delete ${category.name}? ${formatEntryCount(entryCount)} will stay, without a category.`
                : `Delete ${category.name}?`,
            )
          }
        >
          Delete category
        </Button>
      ) : null}
      <ConfirmDialog {...confirmation} />
    </Form>
  );
}
