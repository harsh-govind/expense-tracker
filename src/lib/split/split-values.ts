import { toMoneyInput } from "@/lib/money/money";
import { FULL_PERCENT, splitAmount } from "@/lib/split/split";
import type { SplitModeName } from "@/types/split/split.types";

export function getEvenValues(
  total: number,
  mode: SplitModeName,
  selected: string[],
): Record<string, string> {
  const split = splitAmount(
    mode === "PERCENT" ? FULL_PERCENT : total,
    "EQUAL",
    selected.map((personId) => ({ personId, value: 0 })),
  );

  return split.ok
    ? Object.fromEntries(
        split.shares.map(({ personId, amount }) => [
          personId,
          toMoneyInput(amount),
        ]),
      )
    : {};
}
