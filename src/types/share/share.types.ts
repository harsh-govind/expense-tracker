import type { PersonHistoryItem } from "@/types/person/person.types";

export interface SharedBalance {
  ownerName: string;
  personName: string;
  balance: number;
  history: Pick<
    PersonHistoryItem,
    "id" | "kind" | "title" | "date" | "change"
  >[];
}

export type ShareResult =
  | { ok: true; url: string }
  | { ok: false; error: string };

export interface SharePersonProps {
  personId: string;
  name: string;
  balance: number;
  url: string | null;
}

export interface SharePageProps {
  params: Promise<{ token: string }>;
}
