import { APP_ROUTES } from "@/constants/app/app.constants";
import { SYNC_LIMIT } from "@/constants/offline/offline.constants";
import {
  dropEntry,
  getWaitingEntries,
  keepEntry,
} from "@/lib/offline/offline-store";
import type { SyncResult } from "@/types/offline/offline.types";

let running: Promise<number> | null = null;

async function sendWaiting(userId: string) {
  const entries = (await getWaitingEntries(userId)).filter(
    ({ error }) => !error,
  );
  let count = 0;

  for (let start = 0; start < entries.length; start += SYNC_LIMIT) {
    const batch = entries.slice(start, start + SYNC_LIMIT);
    const response = await fetch(APP_ROUTES.syncEntries, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId,
        entries: batch.map(({ key, input }) => ({ key, input })),
      }),
    });

    if (!response.ok) {
      break;
    }

    const { results }: { results: SyncResult[] } = await response.json();

    for (const result of results) {
      const entry = batch.find(({ key }) => key === result.key);

      if (result.ok) {
        await dropEntry(result.key);
        count += 1;
      } else if (entry) {
        await keepEntry({ ...entry, error: result.error });
      }
    }
  }

  return count;
}

export function syncEntries(userId: string) {
  running ??= sendWaiting(userId).finally(() => {
    running = null;
  });
  return running;
}

export function isConnectionError(error: unknown) {
  return !navigator.onLine || error instanceof TypeError;
}
