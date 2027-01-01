"use client";

import { useEffect } from "react";

import { REFRESH_AFTER_MS } from "@/constants/layout/layout.constants";

export function useRefreshOnReturn(onRefresh: () => void) {
  useEffect(() => {
    let hiddenAt: number | null = null;

    function handleChange() {
      if (document.hidden) {
        hiddenAt = Date.now();
        return;
      }

      if (
        hiddenAt &&
        navigator.onLine &&
        Date.now() - hiddenAt > REFRESH_AFTER_MS
      ) {
        onRefresh();
      }

      hiddenAt = null;
    }

    document.addEventListener("visibilitychange", handleChange);
    return () => document.removeEventListener("visibilitychange", handleChange);
  }, [onRefresh]);
}
