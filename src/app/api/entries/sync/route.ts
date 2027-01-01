import { revalidatePath } from "next/cache";

import { SYNC_LIMIT } from "@/constants/offline/offline.constants";
import { parseEntryInput } from "@/lib/entry/entry-input";
import { parseId, toFields } from "@/lib/input/input";
import { getCurrentSession } from "@/services/auth/session.service";
import { getBudgetAlerts } from "@/services/budget/budget.service";
import { saveEntryOnce } from "@/services/entry/entry.service";
import { defer } from "@/services/notification/notification.service";
import type { SyncResult } from "@/types/offline/offline.types";

const MAX_BYTES = 1024 * 1024;

export async function POST(request: Request) {
  const session = await getCurrentSession();
  const size = Number(request.headers.get("content-length"));

  if (
    !session ||
    request.headers.get("content-type") !== "application/json" ||
    !size ||
    size > MAX_BYTES
  ) {
    return new Response(null, { status: session ? 400 : 401 });
  }

  const body = toFields(await request.json().catch(() => null));
  const userId = session.user.id;

  if (body.userId !== userId || !Array.isArray(body.entries)) {
    return new Response(null, { status: 409 });
  }

  const results: SyncResult[] = [];

  for (const item of body.entries.slice(0, SYNC_LIMIT)) {
    const fields = toFields(item);
    const key = parseId(fields.key);

    if (!key) {
      continue;
    }

    const parsed = parseEntryInput(fields.input);

    if (!parsed.ok) {
      results.push({ key, ok: false, error: parsed.error });
      continue;
    }

    const saved = await saveEntryOnce(userId, key, parsed.value).catch(
      (error) => {
        console.error("Offline entry failed", error);
        return null;
      },
    );

    if (!saved) {
      continue;
    }

    results.push(
      saved.ok ? { key, ok: true } : { key, ok: false, error: saved.error },
    );

    if (saved.ok && parsed.value.type === "EXPENSE") {
      defer(() => getBudgetAlerts(userId, parsed.value));
    }
  }

  revalidatePath("/", "layout");
  return Response.json({ results });
}
