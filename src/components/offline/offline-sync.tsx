"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { WaitingList } from "@/components/offline/waiting-list";
import { PlainButton } from "@/components/ui/plain-button";
import { Sheet } from "@/components/ui/sheet";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { OPTIONS_MAX_AGE_MS } from "@/constants/offline/offline.constants";
import { useOnline } from "@/hooks/offline/use-online";
import { useWaitingEntries } from "@/hooks/offline/use-waiting-entries";
import { isFormPage } from "@/lib/layout/form-page";
import { dropEntry, saveOfflineOptions } from "@/lib/offline/offline-store";
import { syncEntries } from "@/lib/offline/offline-sync";
import type {
  EntryOptionsResponse,
  OfflineSyncProps,
} from "@/types/offline/offline.types";

async function refreshOptions(userId: string) {
  const response = await fetch(APP_ROUTES.entryOptions);

  if (!response.ok) {
    return;
  }

  const data: EntryOptionsResponse = await response.json();

  if (data.userId !== userId) {
    return;
  }

  await saveOfflineOptions({ userId, options: data.options });

  if ("setAppBadge" in navigator) {
    await (data.unread
      ? navigator.setAppBadge(data.unread)
      : navigator.clearAppBadge());
  }
}

export function OfflineSync({ userId }: OfflineSyncProps) {
  const router = useRouter();
  const pathname = usePathname();
  const isOnline = useOnline();
  const entries = useWaitingEntries(userId);
  const loadedAt = useRef(0);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    async function run() {
      if (!navigator.onLine || document.hidden) {
        return;
      }

      const count = await syncEntries(userId).catch(() => 0);

      if (count) {
        toast.success(
          `${count} ${count === 1 ? "entry" : "entries"} added from when you were offline`,
        );
        router.refresh();
      }

      if (count || Date.now() - loadedAt.current > OPTIONS_MAX_AGE_MS) {
        loadedAt.current = Date.now();
        await refreshOptions(userId).catch(() => {
          loadedAt.current = 0;
        });
      }
    }

    void run();
    window.addEventListener("online", run);
    document.addEventListener("visibilitychange", run);
    return () => {
      window.removeEventListener("online", run);
      document.removeEventListener("visibilitychange", run);
    };
  }, [router, userId]);

  if (isFormPage(pathname) || (isOnline && !entries.length)) {
    return null;
  }

  const hasProblem = entries.some(({ error }) => error);
  const waiting = `${entries.length} ${entries.length === 1 ? "entry" : "entries"}`;

  return (
    <>
      <PlainButton
        disabled={!entries.length}
        onClick={() => setIsOpen(true)}
        className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-20 mx-auto w-fit rounded-full border bg-surface px-4 py-2 text-sm font-medium shadow-lg md:bottom-6"
      >
        <span role="status">
          {hasProblem
            ? `${waiting} couldn't be added`
            : entries.length
              ? `${isOnline ? "Adding" : "Offline."} ${waiting}${isOnline ? "" : " waiting"}`
              : "You're offline"}
        </span>
      </PlainButton>
      <Sheet
        title="Waiting to be added"
        isOpen={isOpen && entries.length > 0}
        onClose={() => setIsOpen(false)}
      >
        <WaitingList
          entries={entries}
          onRemove={(key) => void dropEntry(key)}
        />
      </Sheet>
    </>
  );
}
