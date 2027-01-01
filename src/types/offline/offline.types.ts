import type { EntryFormOptions } from "@/types/entry/entry.types";

export interface OfflineOptions {
  userId: string;
  options: EntryFormOptions;
}

export interface WaitingEntry {
  key: string;
  userId: string;
  input: Record<string, unknown>;
  savedAt: string;
  error?: string;
}

export interface EntryOptionsResponse extends OfflineOptions {
  unread: number;
}

export type SyncResult =
  | { key: string; ok: true }
  | { key: string; ok: false; error: string };

export interface OfflineSyncProps {
  userId: string;
}

export interface WaitingListProps {
  entries: WaitingEntry[];
  onRemove: (key: string) => void;
}
