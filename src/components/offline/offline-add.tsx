"use client";

import { useEffect, useState } from "react";

import { Logo } from "@/components/brand/logo";
import { EntryForm } from "@/components/entry/entry-form";
import { WaitingList } from "@/components/offline/waiting-list";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { useOnline } from "@/hooks/offline/use-online";
import { useWaitingEntries } from "@/hooks/offline/use-waiting-entries";
import { todayKey } from "@/lib/date/date";
import { dropEntry, getOfflineOptions } from "@/lib/offline/offline-store";
import type { OfflineOptions } from "@/types/offline/offline.types";

export function OfflineAdd() {
  const isOnline = useOnline();
  const [saved, setSaved] = useState<OfflineOptions | null>(null);
  const [count, setCount] = useState(0);
  const entries = useWaitingEntries(saved?.userId ?? null);

  useEffect(() => {
    getOfflineOptions()
      .then((value) => setSaved(value ?? null))
      .catch(() => {});
  }, []);

  function goBack() {
    window.location.href =
      window.location.pathname === APP_ROUTES.offline
        ? APP_ROUTES.home
        : window.location.href;
  }

  return (
    <main className="mx-auto grid max-w-3xl grid-cols-1 gap-4 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+1rem)]">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <Logo />
        <Button variant="secondary" onClick={goBack}>
          {isOnline ? "Open the app" : "Try again"}
        </Button>
      </div>
      <Card>
        <p role="status" className="text-[15px] font-semibold">
          {isOnline ? "You're back online" : "You're offline"}
        </p>
        <p className="text-sm text-secondary">
          {saved
            ? "You can still add entries. They're kept on this device and added when you open the app with a connection."
            : "Open the app once with a connection, and you can add entries here next time."}
        </p>
      </Card>
      {entries.length ? (
        <Card title="Waiting to be added">
          <WaitingList
            entries={entries}
            onRemove={(key) => void dropEntry(key)}
          />
        </Card>
      ) : null}
      {saved ? (
        <EntryForm
          key={count}
          entry={null}
          options={{
            ...saved.options,
            canAddAttachments: false,
            today: todayKey(),
          }}
          userId={saved.userId}
          onKept={() => {
            setCount(count + 1);
            window.scrollTo({ top: 0 });
          }}
        />
      ) : null}
    </main>
  );
}
