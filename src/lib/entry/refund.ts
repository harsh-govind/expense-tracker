import { divide } from "@/lib/split/split";

export function getRefundShare(
  refunded: number,
  amount: number,
  myShare: number,
) {
  return amount > 0
    ? Math.min(Math.round((refunded * myShare) / amount), myShare)
    : 0;
}

export function splitRefund(
  refunded: number,
  amount: number,
  myShare: number,
  shares: number[],
) {
  const rest = refunded - getRefundShare(refunded, amount, myShare);
  return rest > 0 && shares.some((share) => share > 0)
    ? divide(rest, shares)
    : shares.map(() => 0);
}
