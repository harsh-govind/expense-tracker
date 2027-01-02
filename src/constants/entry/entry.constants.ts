import type { SplitModeName } from "@/types/split/split.types";
import type { EntrySort, EntryTypeName } from "@/types/entry/entry.types";
import type { Option } from "@/types/ui/ui.types";

export const ENTRY_TYPES: readonly Option<EntryTypeName>[] = [
  { value: "EXPENSE", label: "Expense" },
  { value: "INCOME", label: "Income" },
  { value: "TRANSFER", label: "Transfer" },
];

export const SPLIT_MODES: readonly Option<SplitModeName>[] = [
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

export const ENTRY_SORTS: readonly Option<EntrySort>[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "largest", label: "Largest first" },
  { value: "smallest", label: "Smallest first" },
];

export const NO_CATEGORY = "none";

export const SEARCH_LENGTH = 80;

export const ENTRY_MAX_RESULTS = 2000;

export const REFUND_RESULTS = 30;

export const REFUND_SEARCH_DELAY = 250;
