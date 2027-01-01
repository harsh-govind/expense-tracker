import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/database/prisma";
import { diffSnapshots } from "@/lib/history/history-diff";
import { getHistoryActor } from "@/services/history/history-actor";
import { takeSnapshot } from "@/services/history/history-snapshot";
import type {
  HistoryArea,
  HistoryChange,
  HistoryEventInput,
} from "@/types/history/history.types";

export async function recordEvent(
  userId: string,
  { changes, snapshot, ...event }: HistoryEventInput,
) {
  try {
    await prisma.historyEvent.create({
      data: {
        ...event,
        ...(await getHistoryActor()),
        userId,
        changes: changes as unknown as Prisma.InputJsonValue,
        snapshot: (snapshot ?? undefined) as
          | Prisma.InputJsonValue
          | undefined,
      },
    });
  } catch (error) {
    console.error("History failed", event.area, event.action, error);
  }
}

export function recordAccess(
  userId: string,
  title: string,
  changes: HistoryChange[] = [],
) {
  return recordEvent(userId, {
    action: "ACCESS",
    area: "ACCESS",
    itemId: null,
    title,
    changes,
  });
}

export async function track<Result extends { ok: boolean }>(
  userId: string,
  area: Exclude<HistoryArea, "ACCESS">,
  id: string | null,
  run: () => Promise<Result>,
  isRestoring = false,
): Promise<Result> {
  const before = id ? await takeSnapshot(userId, area, id) : null;
  const result = await run();
  const itemId = id ?? ("id" in result ? String(result.id) : null);

  if (!result.ok || !itemId) {
    return result;
  }

  const after = await takeSnapshot(userId, area, itemId).catch((error) => {
    console.error("History failed", area, error);
    return before;
  });
  const title = (after ?? before)?.title;
  const changes = diffSnapshots(before, after);

  if (title && changes.length) {
    await recordEvent(userId, {
      action: isRestoring
        ? "RESTORE"
        : before
          ? after
            ? "UPDATE"
            : "DELETE"
          : "CREATE",
      area,
      itemId,
      title,
      changes,
      snapshot: before?.data,
    });
  }

  return result;
}
