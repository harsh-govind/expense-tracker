import { getCurrentSession } from "@/services/auth/session.service";
import { getEntryFormOptions } from "@/services/entry/entry.service";
import { countUnread } from "@/services/notification/notification.service";
import type { EntryOptionsResponse } from "@/types/offline/offline.types";

export async function GET() {
  const session = await getCurrentSession();

  if (!session) {
    return new Response(null, { status: 401 });
  }

  const userId = session.user.id;
  const [options, unread] = await Promise.all([
    getEntryFormOptions(userId),
    countUnread(userId),
  ]);

  return Response.json(
    { userId, options, unread } satisfies EntryOptionsResponse,
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
