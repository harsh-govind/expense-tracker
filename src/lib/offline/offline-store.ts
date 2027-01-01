import {
  OFFLINE_DATABASE,
  OFFLINE_EVENT,
  OFFLINE_STORES,
} from "@/constants/offline/offline.constants";
import type {
  OfflineOptions,
  WaitingEntry,
} from "@/types/offline/offline.types";

const CURRENT = "current";

type StoreName = (typeof OFFLINE_STORES)[keyof typeof OFFLINE_STORES];

function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(OFFLINE_DATABASE, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(OFFLINE_STORES.options);
      request.result.createObjectStore(OFFLINE_STORES.waiting, {
        keyPath: "key",
      });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<Result>(
  name: StoreName,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<Result>,
) {
  const database = await open();

  try {
    return await new Promise<Result>((resolve, reject) => {
      const transaction = database.transaction(name, mode);
      const request = run(transaction.objectStore(name));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

function announce() {
  window.dispatchEvent(new Event(OFFLINE_EVENT));
}

export async function saveOfflineOptions(value: OfflineOptions) {
  await withStore(OFFLINE_STORES.options, "readwrite", (store) =>
    store.put(value, CURRENT),
  );
}

export function getOfflineOptions(): Promise<OfflineOptions | undefined> {
  return withStore(OFFLINE_STORES.options, "readonly", (store) =>
    store.get(CURRENT),
  );
}

export async function forgetOfflineOptions() {
  await withStore(OFFLINE_STORES.options, "readwrite", (store) =>
    store.clear(),
  );
}

export async function forgetOfflineData() {
  await forgetOfflineOptions();
  await withStore(OFFLINE_STORES.waiting, "readwrite", (store) =>
    store.clear(),
  );
}

export async function keepEntry(entry: WaitingEntry) {
  await withStore(OFFLINE_STORES.waiting, "readwrite", (store) =>
    store.put(entry),
  );
  announce();
}

export async function dropEntry(key: string) {
  await withStore(OFFLINE_STORES.waiting, "readwrite", (store) =>
    store.delete(key),
  );
  announce();
}

export async function getWaitingEntries(
  userId: string,
): Promise<WaitingEntry[]> {
  const entries: WaitingEntry[] = await withStore(
    OFFLINE_STORES.waiting,
    "readonly",
    (store) => store.getAll(),
  );
  return entries
    .filter((entry) => entry.userId === userId)
    .sort((a, b) => a.savedAt.localeCompare(b.savedAt));
}
