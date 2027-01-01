"use client";

import { useEffect, useState, type RefObject } from "react";

import { PULL_LIMIT, PULL_TRIGGER } from "@/constants/layout/layout.constants";

export function usePullToRefresh(
  ref: RefObject<HTMLElement | null>,
  isEnabled: boolean,
  onRefresh: () => void,
) {
  const [distance, setDistance] = useState(0);

  useEffect(() => {
    const element = ref.current;

    if (!element || !isEnabled) {
      return;
    }

    let start: { x: number; y: number } | null = null;
    let pulled = 0;

    function update(value: number) {
      pulled = value;
      setDistance(value);
    }

    function handleStart({ touches }: TouchEvent) {
      start =
        window.scrollY <= 0 && touches.length === 1
          ? { x: touches[0].clientX, y: touches[0].clientY }
          : null;
    }

    function handleMove({ touches }: TouchEvent) {
      if (!start) {
        return;
      }

      const x = touches[0].clientX - start.x;
      const y = touches[0].clientY - start.y;

      if (!pulled && (Math.abs(x) > Math.abs(y) || y < 0)) {
        start = null;
        return;
      }

      update(window.scrollY > 0 ? 0 : Math.min(Math.max(y, 0) / 2, PULL_LIMIT));
    }

    function handleEnd() {
      if (pulled >= PULL_TRIGGER) {
        onRefresh();
      }

      start = null;
      update(0);
    }

    function handleCancel() {
      start = null;
      update(0);
    }

    element.addEventListener("touchstart", handleStart, { passive: true });
    element.addEventListener("touchmove", handleMove, { passive: true });
    element.addEventListener("touchend", handleEnd);
    element.addEventListener("touchcancel", handleCancel);
    return () => {
      element.removeEventListener("touchstart", handleStart);
      element.removeEventListener("touchmove", handleMove);
      element.removeEventListener("touchend", handleEnd);
      element.removeEventListener("touchcancel", handleCancel);
    };
  }, [ref, isEnabled, onRefresh]);

  return distance;
}
