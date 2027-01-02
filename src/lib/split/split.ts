import type {
  SplitModeName,
  SplitParticipant,
  SplitResult,
} from "@/types/split/split.types";

export const FULL_PERCENT = 10_000;

export function divide(total: number, weights: number[]) {
  const sum = weights.reduce((all, weight) => all + weight, 0);
  const shares = weights.map((weight) => {
    const product = BigInt(total) * BigInt(weight);
    return {
      amount: Number(product / BigInt(sum)),
      remainder: Number(product % BigInt(sum)),
    };
  });
  const missing = total - shares.reduce((all, share) => all + share.amount, 0);
  const order = shares
    .map((share, index) => ({ index, remainder: share.remainder }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);

  for (const { index } of order.slice(0, missing)) {
    shares[index].amount += 1;
  }

  return shares.map((share) => share.amount);
}

export function splitAmount(
  total: number,
  mode: SplitModeName,
  participants: SplitParticipant[],
): SplitResult {
  if (!participants.length) {
    return { ok: false, error: "Pick at least one person to split with." };
  }

  if (mode === "EXACT") {
    const sum = participants.reduce((all, { value }) => all + value, 0);

    if (sum !== total) {
      return { ok: false, error: "The amounts must add up to the total." };
    }

    return {
      ok: true,
      shares: participants.map(({ personId, value }) => ({
        personId,
        amount: value,
        percent: null,
      })),
    };
  }

  const isPercent = mode === "PERCENT";
  const weights = participants.map(({ value }) => (isPercent ? value : 1));

  if (
    isPercent &&
    weights.reduce((all, weight) => all + weight, 0) !== FULL_PERCENT
  ) {
    return { ok: false, error: "The percentages must add up to 100." };
  }

  const amounts = divide(total, weights);

  return {
    ok: true,
    shares: participants.map(({ personId, value }, index) => ({
      personId,
      amount: amounts[index],
      percent: isPercent ? value : null,
    })),
  };
}
