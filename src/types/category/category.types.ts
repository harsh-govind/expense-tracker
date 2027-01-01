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
}

export interface CategoryFormProps {
  category: CategoryView | null;
  type: CategoryType;
  onDone: () => void;
}
