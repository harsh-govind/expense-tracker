import { Money } from "@/components/money/money";
import type { PersonBalanceProps } from "@/types/person/person.types";

export function PersonBalance({ balance }: PersonBalanceProps) {
  if (!balance) {
    return <span className="text-sm text-subtle">Settled</span>;
  }

  return (
    <span className="grid shrink-0 justify-items-end">
      <span
        className={`text-[15px] font-medium tabular-nums ${balance > 0 ? "text-positive" : "text-negative"}`}
      >
        <Money amount={Math.abs(balance)} />
      </span>
      <span className="text-[13px] text-subtle">
        {balance > 0 ? "owes you" : "you owe"}
      </span>
    </span>
  );
}
