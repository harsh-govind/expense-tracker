"use client";

import { useState } from "react";

import { CategoryForm } from "@/components/category/category-form";
import { Icon } from "@/components/icon/icon";
import { IconTile } from "@/components/icon/icon-tile";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Segmented } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { useAction } from "@/hooks/ui/use-action";
import { removeTagAction } from "@/lib/category/category-actions";
import type {
  CategoryManagerProps,
  CategoryType,
  CategoryView,
} from "@/types/category/category.types";

export function CategoryManager({ categories, tags }: CategoryManagerProps) {
  const { isPending, run, confirmation } = useAction();
  const [type, setType] = useState<CategoryType>("EXPENSE");
  const [editing, setEditing] = useState<CategoryView | "new" | null>(null);

  return (
    <>
      <PageHeader
        title="Categories and tags"
        backHref={APP_ROUTES.settings}
        action={
          <Button variant="secondary" onClick={() => setEditing("new")}>
            <Icon name="plus" />
            Add
          </Button>
        }
      />
      <Segmented
        label="Category type"
        value={type}
        options={[
          { value: "EXPENSE", label: "Expense" },
          { value: "INCOME", label: "Income" },
        ]}
        onChange={setType}
      />
      <Card>
        <ul className="-my-1 grid gap-x-6 sm:grid-cols-2">
          {categories
            .filter((category) => category.type === type)
            .map((category) => (
              <li key={category.id}>
                <button
                  type="button"
                  onClick={() => setEditing(category)}
                  className="flex w-full items-center gap-3 py-2 text-left text-[15px] font-medium"
                >
                  <IconTile name={category.icon} tone={category.tone} />
                  <span className="truncate">{category.name}</span>
                </button>
              </li>
            ))}
        </ul>
      </Card>
      <Card title="Tags">
        {tags.length ? (
          <ul className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <li
                key={tag.id}
                className="flex items-center rounded-full border pl-3.5 text-sm"
              >
                #{tag.name}
                <button
                  type="button"
                  aria-label={`Delete tag ${tag.name}`}
                  disabled={isPending}
                  onClick={() =>
                    run(
                      () => removeTagAction(tag.id),
                      undefined,
                      `Remove #${tag.name} from every entry?`,
                    )
                  }
                  className="flex size-10 items-center justify-center text-subtle hover:text-foreground"
                >
                  <Icon name="close" className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-secondary">
            Tags you add to entries show up here.
          </p>
        )}
      </Card>
      <Sheet
        title={editing === "new" ? "Add category" : "Edit category"}
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
      >
        <CategoryForm
          category={editing === "new" ? null : editing}
          type={type}
          onDone={() => setEditing(null)}
        />
      </Sheet>
      <ConfirmDialog {...confirmation} />
    </>
  );
}
