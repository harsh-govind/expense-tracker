import { revalidatePath } from "next/cache";

import { BACKUP_MAX_BYTES } from "@/constants/data/data.constants";
import { backupSchema } from "@/lib/data/backup";
import { getCurrentSession } from "@/services/auth/session.service";
import { restoreBackup } from "@/services/data/restore.service";

export async function POST(request: Request) {
  const session = await getCurrentSession();

  if (!session) {
    return Response.json({ error: "Sign in again." }, { status: 401 });
  }

  if (request.headers.get("content-type") !== "application/json") {
    return Response.json({ error: "Pick a backup file." }, { status: 415 });
  }

  const size = Number(request.headers.get("content-length"));

  if (!size || size > BACKUP_MAX_BYTES) {
    return Response.json({ error: "That backup is too big." }, { status: 413 });
  }

  const backup = backupSchema.safeParse(await request.json().catch(() => null));

  if (!backup.success) {
    return Response.json(
      { error: "That isn't a backup from this app." },
      { status: 400 },
    );
  }

  try {
    const result = await restoreBackup(session.user.id, backup.data);
    revalidatePath("/", "layout");
    return Response.json(result);
  } catch (error) {
    console.error("Restore failed", error);
    return Response.json(
      { error: "Couldn't restore it. Nothing was changed." },
      { status: 500 },
    );
  }
}
