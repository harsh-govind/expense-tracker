"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";
import { loadPush, setPush } from "@/lib/push/push-client";
import type { PushSettingsProps } from "@/types/notification/notification.types";

type PushState = "loading" | "on" | "off" | "unsupported";

export function PushSettings({ appId, userId }: PushSettingsProps) {
  const [state, setState] = useState<PushState>("loading");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!appId) {
      return;
    }

    let isCurrent = true;

    loadPush(appId, userId)
      .then((sdk) => {
        if (isCurrent) {
          setState(
            !sdk.Notifications.isPushSupported()
              ? "unsupported"
              : sdk.Notifications.permission &&
                  sdk.User.PushSubscription.optedIn
                ? "on"
                : "off",
          );
        }
      })
      .catch(() => {
        if (isCurrent) {
          setState("unsupported");
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [appId, userId]);

  if (!appId) {
    return null;
  }

  function change(isOn: boolean) {
    startTransition(async () => {
      try {
        const isEnabled = await setPush(await loadPush(appId!, userId), isOn);
        setState(isEnabled ? "on" : "off");

        if (isOn && !isEnabled) {
          toast.error(
            "Notifications are blocked. Allow them for this site in your browser settings.",
          );
        }
      } catch {
        toast.error("Couldn't change notifications. Please try again.");
      }
    });
  }

  return (
    <label className="flex cursor-pointer items-center justify-between gap-3">
      <span>
        <span className="block text-[15px] font-medium">
          Notify me on this device
        </span>
        <span className="block text-[13px] text-subtle">
          {state === "unsupported"
            ? "This browser can't show them. On iPhone, add the app to your Home Screen and open it from there."
            : "Even when the app is closed"}
        </span>
      </span>
      {state === "unsupported" ? null : (
        <span
          className={
            state === "loading" || isPending
              ? "pointer-events-none opacity-50"
              : undefined
          }
        >
          <Switch isOn={state === "on"} onChange={change} />
        </span>
      )}
    </label>
  );
}
