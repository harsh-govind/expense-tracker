import type { AccountView } from "@/types/account/account.types";
import type { ActionResult } from "@/types/action/action.types";
import type { CategoryView, TagView } from "@/types/category/category.types";
import type { IconName } from "@/types/icon/icon.types";
import type { ToneName } from "@/types/icon/tone.types";
import type {
  AttachmentLink,
  AttachmentView,
} from "@/types/attachment/attachment.types";
import type { RecurringView } from "@/types/recurring/recurring.types";
import type { PersonView } from "@/types/person/person.types";
import type {
  SplitModeName,
  SplitParticipant,
  SplitShare,
} from "@/types/split/split.types";

export type EntryTypeName = "EXPENSE" | "INCOME" | "TRANSFER";

export interface EntryInput {
  type: EntryTypeName;
  title: string;
  description: string;
  isRecord: boolean;
  amount: number;
  date: string;
  time: string | null;
  accountId: string | null;
  toAccountId: string | null;
  categoryId: string | null;
  paidById: string | null;
  splitMode: SplitModeName | null;
  shares: SplitShare[];
  tags: string[];
  attachments: AttachmentLink[] | null;
  refundOfId: string | null;
}

export interface RefundLink {
  id: string;
  title: string;
  date: string;
  amount: number;
}

export interface RefundTarget extends RefundLink {
  accountId: string | null;
  left: number;
}

export interface SharedRefund {
  id: string;
  personId: string;
  title: string;
  amount: number;
  part: number;
  date: string;
  createdAt: Date;
}

export interface RefundedExpense {
  date: string;
  categoryId: string | null;
  accountId: string | null;
  tagIds: string[];
  refunded: number;
}

export type EntryOrigin =
  | { recurringId: string; date: string }
  | { clientKey: string };

export interface EntryPrefill {
  type: EntryTypeName;
  amount: number | null;
  toAccountId: string | null;
  refundOf?: RefundTarget | null;
}

export type SaveEntryResult =
  | { ok: true; alerts: string[] }
  | Extract<ActionResult, { ok: false }>;

export interface EntryView {
  id: string;
  type: EntryTypeName;
  title: string;
  icon: IconName;
  tone: ToneName;
  isRecord: boolean;
  amount: number;
  myShare: number;
  refunded: number;
  refundOfId: string | null;
  date: string;
  time: string | null;
  detail: string;
  tags: string[];
}

export interface EntryDraft {
  id: string;
  type: EntryTypeName;
  title: string;
  description: string;
  isRecord: boolean;
  amount: number;
  date: string;
  time: string | null;
  accountId: string | null;
  toAccountId: string | null;
  categoryId: string | null;
  paidById: string | null;
  splitMode: SplitModeName | null;
  participants: SplitParticipant[];
  tags: string[];
  attachments: AttachmentView[];
  refundOf: RefundTarget | null;
  refunds: RefundLink[];
}

export type EntrySort = "newest" | "oldest" | "largest" | "smallest";

export interface EntryFilters {
  query: string;
  type: EntryTypeName | null;
  accountIds: string[];
  categoryIds: string[];
  tagIds: string[];
  personIds: string[];
  isRecord: boolean | null;
  hasAttachment: boolean | null;
  from: string | null;
  to: string | null;
  min: number | null;
  max: number | null;
  sort: EntrySort;
  limit: number;
}

export interface EntryFilterOptions {
  accounts: AccountView[];
  categories: CategoryView[];
  tags: TagView[];
  people: PersonView[];
}

export interface FilterChip {
  key: string;
  label: string;
  without: Partial<EntryFilters>;
}

export interface EntrySummary {
  count: number;
  spent: number;
  income: number;
}

export interface EntryFormOptions {
  accounts: AccountView[];
  categories: CategoryView[];
  tags: TagView[];
  people: PersonView[];
  defaultAccountId: string | null;
  canAddAttachments: boolean;
  today: string;
}

export interface EntryFormProps {
  entry: EntryDraft | null;
  options: EntryFormOptions;
  prefill?: EntryPrefill;
  recurring?: RecurringView;
  isRecurring?: boolean;
  userId?: string;
  onKept?: () => void;
}

export interface RefundPickerProps {
  value: RefundTarget | null;
  refundId: string | null;
  onChange: (value: RefundTarget | null) => void;
}

export interface RefundListProps {
  entry: EntryDraft;
}

export interface SplitEditorProps {
  amount: number;
  people: PersonView[];
  paidById: string | null;
  mode: SplitModeName;
  selected: string[];
  values: Record<string, string>;
  onPaidByChange: (personId: string | null) => void;
  onModeChange: (mode: SplitModeName) => void;
  onSelectedChange: (selected: string[]) => void;
  onValuesChange: (values: Record<string, string>) => void;
}

export interface TagInputProps {
  tags: TagView[];
  value: string[];
  onChange: (value: string[]) => void;
}

export interface EntryListProps {
  isFlat?: boolean;
  entries: EntryView[];
  today: string;
}

export interface EntryFiltersProps {
  filters: EntryFilters;
  options: EntryFilterOptions;
  today: string;
}

export interface EntryFilterFormProps extends EntryFiltersProps {
  onApply: (filters: EntryFilters) => void;
}

export interface FilterGroupProps {
  label: string;
  items: { id: string; name: string }[];
  value: string[];
  onChange: (value: string[]) => void;
}

export interface ActivityPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export interface EntryPageProps {
  params: Promise<{ entryId: string }>;
}

export interface EntryRowProps {
  entry: EntryView;
  day?: string;
}
