"use client";

import { useSyncExternalStore } from "react";

import { areAmountsHidden, watchAmounts } from "@/lib/money/money-privacy";

export function useAmountsHidden() {
  return useSyncExternalStore(watchAmounts, areAmountsHidden, () => false);
}
