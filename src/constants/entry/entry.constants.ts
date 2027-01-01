import type { SplitModeName } from "@/types/split/split.types";
import type { EntryTypeName } from "@/types/entry/entry.types";
import type { SegmentedOption } from "@/types/ui/ui.types";

export const ENTRY_TYPES: readonly SegmentedOption<EntryTypeName>[] = [
  { value: "EXPENSE", label: "Expense" },
  { value: "INCOME", label: "Income" },
  { value: "TRANSFER", label: "Transfer" },
];

export const SPLIT_MODES: readonly SegmentedOption<SplitModeName>[] = [
  { value: "EQUAL", label: "Equally" },
  { value: "PERCENT", label: "By %" },
  { value: "EXACT", label: "By amount" },
];

export const SPLIT_ME = "me";

export const ENTRY_LIMITS = {
  title: 80,
  description: 1000,
  tags: 20,
  participants: 50,
} as const;

export const ENTRY_PAGE_SIZE = 50;

export const ENTRY_FILTER_MONTHS = 24;

export const ENTRY_MAX_RESULTS = 2000;
