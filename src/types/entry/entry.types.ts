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
  accountId: string | null;
  toAccountId: string | null;
  categoryId: string | null;
  paidById: string | null;
  splitMode: SplitModeName | null;
  shares: SplitShare[];
  tags: string[];
  attachments: AttachmentLink[] | null;
}

export type EntryOrigin =
  | { recurringId: string; date: string }
  | { clientKey: string };

export interface EntryPrefill {
  type: EntryTypeName;
  amount: number | null;
  toAccountId: string | null;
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
  date: string;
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
  accountId: string | null;
  toAccountId: string | null;
  categoryId: string | null;
  paidById: string | null;
  splitMode: SplitModeName | null;
  participants: SplitParticipant[];
  tags: string[];
  attachments: AttachmentView[];
}

export interface EntryFilters {
  query: string;
  type: EntryTypeName | null;
  accountId: string | null;
  categoryId: string | null;
  tagId: string | null;
  isRecord: boolean | null;
  month: string | null;
  from?: string;
  to?: string;
  limit: number;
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
  entries: EntryView[];
  today: string;
}

export interface EntryFiltersProps {
  filters: EntryFilters;
  months: string[];
  accounts: AccountView[];
  categories: CategoryView[];
  tags: TagView[];
}

export interface ActivityPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export interface EntryPageProps {
  params: Promise<{ entryId: string }>;
}
