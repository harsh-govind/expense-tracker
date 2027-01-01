import { CATEGORY_NAME_LENGTH } from "@/constants/category/category.constants";
import { parseIcon, parseTone } from "@/lib/icon/icon-input";
import { parseText, toFields } from "@/lib/input/input";
import type { ParseResult } from "@/types/action/action.types";
import type { CategoryInput } from "@/types/category/category.types";

export function parseCategoryInput(input: unknown): ParseResult<CategoryInput> {
  const fields = toFields(input);
  const name = parseText(fields.name, CATEGORY_NAME_LENGTH);
  const icon = parseIcon(fields.icon);

  if (!name || !icon) {
    return { ok: false, error: "Give the category a name and an icon." };
  }

  return {
    ok: true,
    value: {
      type: fields.type === "INCOME" ? "INCOME" : "EXPENSE",
      name,
      icon,
      tone: parseTone(fields.tone),
    },
  };
}
