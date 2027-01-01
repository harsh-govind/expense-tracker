import type {
  HISTORY_ACTIONS,
  HISTORY_AREAS,
  HISTORY_SOURCES,
} from "@/constants/history/history.constants";

export type HistoryActionName = keyof typeof HISTORY_ACTIONS;

export type HistoryArea = keyof typeof HISTORY_AREAS;

export type TrackedArea = Exclude<HistoryArea, "ACCESS" | "IMPORT">;

export type HistorySource = (typeof HISTORY_SOURCES)[number]["value"];

export type HistoryValue = string | string[] | null;

export type HistoryData = Record<string, unknown>;

export interface HistorySnapshot {
  title: string;
  fields: [label: string, value: HistoryValue][];
  data?: HistoryData;
}

export interface HistoryChange {
  field: string;
  before: HistoryValue;
  after: HistoryValue;
}

export interface HistoryActor {
  source: string;
  clientId: string | null;
  device: string | null;
  ipAddress: string | null;
}

export interface HistoryEventInput {
  action: HistoryActionName;
  area: HistoryArea;
  itemId: string | null;
  title: string;
  changes: HistoryChange[];
  snapshot?: HistoryData | null;
}

export interface HistoryEventView extends Omit<HistoryEventInput, "snapshot"> {
  canRestore: boolean;
  id: string;
  source: string;
  isConnected: boolean;
  device: string | null;
  ipAddress: string | null;
  createdAt: string;
  day: string;
}

export interface HistoryFilters {
  query: string;
  area: HistoryArea | null;
  action: HistoryActionName | null;
  source: HistorySource | null;
  itemId: string | null;
  day: string | null;
  limit: number;
}

export interface HistoryDay {
  day: string;
  count: number;
}

export interface HistoryActivity {
  start: string;
  end: string;
  days: HistoryDay[];
  totals: Record<HistoryActionName, number>;
}

export interface DiffPart {
  text: string;
  isChanged: boolean;
}

export interface DiffLine {
  kind: "added" | "removed" | "same";
  parts: DiffPart[];
}

export interface HistoryCalendarProps {
  activity: HistoryActivity;
  filters: HistoryFilters;
}

export interface HistoryFiltersProps {
  filters: HistoryFilters;
}

export interface HistoryGraphProps {
  events: HistoryEventView[];
  today: string;
}

export interface HistoryRowProps {
  event: HistoryEventView;
  isLaneStart: boolean;
  isLaneEnd: boolean;
}

export interface HistoryDiffProps {
  changes: HistoryChange[];
}

export interface HistoryLinkProps {
  itemId: string;
}

export interface HistoryPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}
