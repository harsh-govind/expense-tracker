import type { ActionResult } from "@/types/action/action.types";
import type { PickerIconName } from "@/types/icon/icon.types";
import type { ToneName } from "@/types/icon/tone.types";

export type CategoryType = "EXPENSE" | "INCOME";

export interface CategoryInput {
  type: CategoryType;
  name: string;
  icon: PickerIconName;
  tone: ToneName;
}

export interface CategoryView extends CategoryInput {
  id: string;
}

export type SaveCategoryResult =
  | { ok: true; id: string }
  | Extract<ActionResult, { ok: false }>;

export interface TagView {
  id: string;
  name: string;
}

export interface CategoryManagerProps {
  categories: CategoryView[];
  tags: TagView[];
  entryCounts: Record<string, number>;
}

export interface CategoryFormProps {
  category: CategoryView | null;
  type: CategoryType;
  entryCount?: number;
  onSaved?: (id: string) => void;
  onDone: () => void;
}
