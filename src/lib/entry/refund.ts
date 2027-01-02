export function getRefundShare(
  refunded: number,
  amount: number,
  myShare: number,
) {
  return amount > 0
    ? Math.min(Math.round((refunded * myShare) / amount), myShare)
    : 0;
}
