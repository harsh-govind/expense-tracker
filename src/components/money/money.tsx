import { Fragment } from "react";

import { AMOUNT_MASK } from "@/constants/money/money.constants";
import { formatMoney } from "@/lib/money/money";
import { splitAmounts } from "@/lib/money/money-text";
import type { MoneyProps, MoneyTextProps } from "@/types/money/money.types";

export function MoneyText({ text }: MoneyTextProps) {
  return splitAmounts(text).map((part, index) =>
    part.isAmount ? (
      <Fragment key={index}>
        <span className="amounts-hidden:hidden">{part.text}</span>
        <span className="hidden amounts-hidden:inline">
          <span aria-hidden="true" className="relative top-[0.18em]">
            {AMOUNT_MASK}
          </span>
          <span className="sr-only">hidden amount</span>
        </span>
      </Fragment>
    ) : (
      part.text
    ),
  );
}

export function Money({ amount }: MoneyProps) {
  return <MoneyText text={formatMoney(amount)} />;
}
