import "server-only";

import { MCP_SCOPES } from "@/constants/mcp/mcp.constants";
import { prisma } from "@/lib/database/prisma";
import { getClientName } from "@/lib/mcp/mcp-client";
import { recordAccess } from "@/services/history/history-recorder";
import type {
  McpClaims,
  McpClient,
  McpConnection,
} from "@/types/mcp/mcp.types";

export async function getMcpConnections(
  userId: string,
): Promise<McpConnection[]> {
  const [consents, usage] = await Promise.all([
    prisma.oauthConsent.findMany({
      where: { userId },
      include: { client: { select: { clientId: true, name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.mcpLog.groupBy({
      by: ["clientId"],
      where: { userId },
      _max: { createdAt: true },
    }),
  ]);

  return consents.map(({ client, clientId, scopes, createdAt }) => ({
    clientId,
    name: getClientName(client),
    canWrite: scopes.includes(MCP_SCOPES.write),
    connectedAt: (createdAt ?? new Date(0)).toISOString(),
    lastUsedAt:
      usage
        .find((row) => row.clientId === clientId)
        ?._max.createdAt?.toISOString() ?? null,
  }));
}

export async function findMcpClient(
  claims: McpClaims,
): Promise<McpClient | null> {
  const userId = claims.sub;
  const clientId = typeof claims.azp === "string" ? claims.azp : null;

  if (!userId || !clientId) {
    return null;
  }

  const consent = await prisma.oauthConsent.findFirst({
    where: { userId, clientId },
    include: {
      client: { select: { clientId: true, name: true, disabled: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const connectedAt = Math.floor((consent?.createdAt?.getTime() ?? 0) / 1000);

  if (
    !consent ||
    consent.client.disabled ||
    Number(claims.iat ?? 0) < connectedAt
  ) {
    return null;
  }

  const granted = String(claims.scope ?? "")
    .split(" ")
    .filter((scope) => consent.scopes.includes(scope));

  return granted.includes(MCP_SCOPES.read)
    ? {
        userId,
        clientId,
        clientName: getClientName(consent.client),
        canWrite: granted.includes(MCP_SCOPES.write),
      }
    : null;
}

export async function disconnectMcpClient(userId: string, clientId: string) {
  const where = { userId, clientId };
  const client = await prisma.oauthClient.findUnique({
    where: { clientId },
    select: { clientId: true, name: true },
  });

  await prisma.$transaction([
    prisma.oauthAccessToken.deleteMany({ where }),
    prisma.oauthRefreshToken.deleteMany({ where }),
    prisma.oauthConsent.deleteMany({ where }),
  ]);

  if (client) {
    await recordAccess(userId, `Disconnected ${getClientName(client)}`);
  }
}
