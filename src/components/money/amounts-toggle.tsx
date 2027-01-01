"use client";

import { Icon } from "@/components/icon/icon";
import { PlainButton } from "@/components/ui/plain-button";
import { useAmountsHidden } from "@/hooks/money/use-amounts-hidden";
import { setAmountsHidden } from "@/lib/money/money-privacy";

export function AmountsToggle() {
  const isHidden = useAmountsHidden();

  return (
    <PlainButton
      aria-label={isHidden ? "Show amounts" : "Hide amounts"}
      onClick={() => setAmountsHidden(!isHidden)}
      className="flex size-11 shrink-0 items-center justify-center rounded-full text-secondary hover:bg-muted"
    >
      <Icon name="eye" className="size-5 amounts-hidden:hidden" />
      <Icon name="eyeOff" className="hidden size-5 amounts-hidden:block" />
    </PlainButton>
  );
}
