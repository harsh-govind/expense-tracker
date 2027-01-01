export type SplitModeName = "EQUAL" | "PERCENT" | "EXACT";

export interface SplitParticipant {
  personId: string | null;
  value: number;
}

export interface SplitShare {
  personId: string | null;
  amount: number;
  percent: number | null;
}

export type SplitResult =
  | { ok: true; shares: SplitShare[] }
  | { ok: false; error: string };
