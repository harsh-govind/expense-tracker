import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { MCP_LOG_DAYS } from "@/constants/mcp/mcp.constants";
import { prisma } from "@/lib/database/prisma";
import { addDays, fromDateKey, todayKey } from "@/lib/date/date";
import { recordAccess } from "@/services/history/history-recorder";
import type {
  McpClient,
  McpLogFilter,
  McpLogInput,
} from "@/types/mcp/mcp.types";

export async function writeMcpLog(
  { userId, clientId, clientName }: McpClient,
  { input, ...log }: McpLogInput,
) {
  await prisma.$transaction([
    prisma.mcpLog.create({
      data: {
        ...log,
        userId,
        clientId,
        clientName,
        input: (input ?? {}) as Prisma.InputJsonValue,
      },
    }),
    prisma.mcpLog.deleteMany({
      where: {
        userId,
        createdAt: { lt: fromDateKey(addDays(todayKey(), -MCP_LOG_DAYS)) },
      },
    }),
  ]);
}

export async function listMcpLogs(
  userId: string,
  filter: McpLogFilter,
  limit: number,
) {
  const rows = await prisma.mcpLog.findMany({
    where: {
      userId,
      isChange: filter === "changes" ? true : undefined,
      error: filter === "failed" ? { not: null } : undefined,
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
  });

  return {
    logs: rows.slice(0, limit).map((row) => ({
      id: row.id,
      tool: row.tool,
      clientName: row.clientName,
      isChange: row.isChange,
      input: row.input,
      error: row.error,
      durationMs: row.durationMs,
      createdAt: row.createdAt.toISOString(),
    })),
    hasMore: rows.length > limit,
  };
}

export async function clearMcpLogs(userId: string) {
  await prisma.mcpLog.deleteMany({ where: { userId } });
  await recordAccess(userId, "Cleared the connection log");
}
