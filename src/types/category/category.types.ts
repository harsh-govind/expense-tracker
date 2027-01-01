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

export interface TagView {
  id: string;
  name: string;
}

export interface CategoryManagerProps {
  categories: CategoryView[];
  tags: TagView[];
  entryCounts: Record<string, number>;
}

export interface TagFormProps {
  tag: TagView;
  tags: TagView[];
  onDone: () => void;
}

export interface CategoryFormProps {
  category: CategoryView | null;
  type: CategoryType;
  entryCount?: number;
  onSaved?: (id: string) => void;
  onDone: () => void;
}
