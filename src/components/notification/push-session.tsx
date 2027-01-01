"use client";

import { useEffect } from "react";

import { isPushRemembered, loadPush } from "@/lib/push/push-client";
import type { PushSessionProps } from "@/types/notification/notification.types";

export function PushSession({ appId, userId }: PushSessionProps) {
  useEffect(() => {
    if (isPushRemembered()) {
      loadPush(appId, userId).catch(() => {});
    }
  }, [appId, userId]);

  return null;
}
