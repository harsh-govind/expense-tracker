import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";

import { headers } from "next/headers";

import { HISTORY_APP_SOURCE } from "@/constants/history/history.constants";
import { describeDevice } from "@/lib/history/history-device";
import type { HistoryActor } from "@/types/history/history.types";

const connectedApp = new AsyncLocalStorage<HistoryActor>();

export function runAsConnectedApp<Result>(
  { clientId, clientName }: { clientId: string; clientName: string },
  run: () => Promise<Result>,
) {
  return connectedApp.run(
    { source: clientName, clientId, device: null, ipAddress: null },
    run,
  );
}

export function runAsSource<Result>(
  source: string,
  run: () => Promise<Result>,
) {
  return connectedApp.run(
    { source, clientId: null, device: null, ipAddress: null },
    run,
  );
}

export async function getHistoryActor(): Promise<HistoryActor> {
  const app = connectedApp.getStore();

  if (app) {
    return app;
  }

  const list = await headers().catch(() => null);

  return {
    source: HISTORY_APP_SOURCE,
    clientId: null,
    device: describeDevice(list?.get("user-agent") ?? null),
    ipAddress: list?.get("x-forwarded-for")?.split(",").pop()?.trim() || null,
  };
}
