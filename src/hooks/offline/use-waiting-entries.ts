"use client";

import { useEffect, useState } from "react";

import { OFFLINE_EVENT } from "@/constants/offline/offline.constants";
import { getWaitingEntries } from "@/lib/offline/offline-store";
import type { WaitingEntry } from "@/types/offline/offline.types";

export function useWaitingEntries(userId: string | null) {
  const [entries, setEntries] = useState<WaitingEntry[]>([]);

  useEffect(() => {
    if (!userId) {
      return;
    }

    const load = () =>
      getWaitingEntries(userId)
        .then(setEntries)
        .catch(() => {});

    void load();
    window.addEventListener(OFFLINE_EVENT, load);
    return () => window.removeEventListener(OFFLINE_EVENT, load);
  }, [userId]);

  return entries;
}
