import { IconTile } from "@/components/icon/icon-tile";
import { Money, MoneyText } from "@/components/money/money";
import { ACCOUNT_TYPES } from "@/constants/account/account.constants";
import { formatMoney } from "@/lib/money/money";
import type { AccountRowProps } from "@/types/account/account.types";

export function AccountRow({ account, linkedName }: AccountRowProps) {
  const { label, icon } = ACCOUNT_TYPES[account.type];
  const isCredit = account.type === "CREDIT_CARD";
  const due = Math.max(0, -account.balance);
  const creditDetail = isCredit
    ? [
        due ? "due" : null,
        account.limitLeft === null
          ? null
          : `${formatMoney(account.limitLeft)} left`,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";
  const detail = [
    linkedName
      ? `Uses ${linkedName}`
      : account.isLimitShared
        ? "Shared limit"
        : label,
    account.lastFour ? `•• ${account.lastFour}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <span className="flex w-full min-w-0 items-center gap-3 text-left">
      <IconTile name={icon} tone={account.tone} />
      <span className="grid min-w-0 flex-1">
        <span className="truncate text-[15px] font-medium">{account.name}</span>
        <span className="truncate text-[13px] text-subtle">{detail}</span>
      </span>
      {account.type === "DEBIT_CARD" ? null : (
        <span className="grid shrink-0 justify-items-end">
          <span className="text-[15px] font-medium tabular-nums">
            <Money amount={isCredit && due ? due : account.balance} />
          </span>
          {creditDetail ? (
            <span className="text-[13px] text-subtle tabular-nums">
              <MoneyText text={creditDetail} />
            </span>
          ) : null}
        </span>
      )}
    </span>
  );
}
