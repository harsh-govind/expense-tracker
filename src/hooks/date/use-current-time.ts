"use client";

import { useSyncExternalStore } from "react";

import { currentTime } from "@/lib/date/date";

function subscribe() {
  return () => {};
}

export function useCurrentTime() {
  return useSyncExternalStore(subscribe, currentTime, () => null);
}
