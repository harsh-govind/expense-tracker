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
import {
  removeTagAction,
  reorderCategoriesAction,
} from "@/lib/category/category-actions";
import { formatEntryCount } from "@/lib/entry/entry-count";
import type {
  CategoryManagerProps,
  CategoryType,
  CategoryView,
} from "@/types/category/category.types";

const MOVE_BUTTON_CLASSES =
  "flex size-11 items-center justify-center rounded-full text-secondary hover:bg-muted disabled:opacity-30";

export function CategoryManager({
  categories,
  tags,
  entryCounts,
}: CategoryManagerProps) {
  const { isPending, run, confirmation } = useAction();
  const [type, setType] = useState<CategoryType>("EXPENSE");
  const [editing, setEditing] = useState<CategoryView | "new" | null>(null);
  const [order, setOrder] = useState<CategoryView[] | null>(null);
  const visible =
    order ?? categories.filter((category) => category.type === type);

  function move(index: number, offset: number) {
    const next = [...visible];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    setOrder(next);
  }

  function saveOrder() {
    run(
      () => reorderCategoriesAction(visible.map(({ id }) => id)),
      () => setOrder(null),
    );
  }

  return (
    <>
      <PageHeader
        title="Categories and tags"
        backHref={APP_ROUTES.settings}
        action={
          <Button
            variant="secondary"
            disabled={order !== null}
            onClick={() => setEditing("new")}
          >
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
        onChange={(next) => {
          setOrder(null);
          setType(next);
        }}
      />
      <Card
        title={order ? "Change the order" : "Categories"}
        action={
          order ? (
            <div className="flex gap-4 text-sm font-medium">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setOrder(null)}
                className="min-h-7 text-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={saveOrder}
                className="min-h-7 underline underline-offset-4"
              >
                Save order
              </button>
            </div>
          ) : visible.length > 1 ? (
            <button
              type="button"
              onClick={() => setOrder(visible)}
              className="min-h-7 text-sm font-medium text-secondary underline underline-offset-4"
            >
              Reorder
            </button>
          ) : null
        }
      >
        {visible.length ? (
          <ul className="-my-1">
            {visible.map((category, index) => (
              <li key={category.id} className="flex items-center">
                {order ? (
                  <>
                    <span className="flex min-w-0 flex-1 items-center gap-3 py-2 text-[15px] font-medium">
                      <IconTile name={category.icon} tone={category.tone} />
                      <span className="truncate">{category.name}</span>
                    </span>
                    <button
                      type="button"
                      aria-label={`Move ${category.name} up`}
                      disabled={isPending || index === 0}
                      onClick={() => move(index, -1)}
                      className={MOVE_BUTTON_CLASSES}
                    >
                      <Icon name="up" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${category.name} down`}
                      disabled={isPending || index === visible.length - 1}
                      onClick={() => move(index, 1)}
                      className={MOVE_BUTTON_CLASSES}
                    >
                      <Icon name="down" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditing(category)}
                    className="-mx-2 flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-muted"
                  >
                    <IconTile name={category.icon} tone={category.tone} />
                    <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
                      {category.name}
                    </span>
                    <span className="text-sm text-subtle tabular-nums">
                      {formatEntryCount(entryCounts[category.id] ?? 0)}
                    </span>
                    <Icon name="next" className="size-4 text-subtle" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-secondary">No categories here yet.</p>
        )}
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
          entryCount={
            editing && editing !== "new" ? entryCounts[editing.id] : 0
          }
          onDone={() => setEditing(null)}
        />
      </Sheet>
      <ConfirmDialog {...confirmation} />
    </>
  );
}
