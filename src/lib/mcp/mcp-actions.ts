"use server";

import { revalidatePath } from "next/cache";

import { APP_ROUTES } from "@/constants/app/app.constants";
import { requireUser } from "@/services/auth/session.service";
import { disconnectMcpClient } from "@/services/mcp/mcp-connection.service";
import { clearMcpLogs } from "@/services/mcp/mcp-log.service";
import type { ActionResult } from "@/types/action/action.types";

export async function disconnectMcpAction(
  clientId: string,
): Promise<ActionResult> {
  const user = await requireUser();
  await disconnectMcpClient(user.id, String(clientId));
  revalidatePath(APP_ROUTES.connections);
  return { ok: true };
}

export async function clearMcpLogsAction(): Promise<ActionResult> {
  const user = await requireUser();
  await clearMcpLogs(user.id);
  revalidatePath(APP_ROUTES.connections);
  return { ok: true };
}
