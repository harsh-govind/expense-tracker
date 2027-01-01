import { requireMcpAuth } from "@better-auth/mcp";
import { createMcpHandler } from "@modelcontextprotocol/server";

import { MCP_SCOPES } from "@/constants/mcp/mcp.constants";
import { auth, mcpResource } from "@/lib/auth/auth";
import { findMcpClient } from "@/services/mcp/mcp-connection.service";
import { createExpenseMcpServer } from "@/services/mcp/mcp-server";

const METADATA_URL = new URL(
  "/.well-known/oauth-protected-resource/api/mcp",
  mcpResource,
).href;

export const POST = requireMcpAuth(
  auth,
  async (request, claims) => {
    const client = await findMcpClient(claims);

    if (!client) {
      return Response.json(
        {
          jsonrpc: "2.0",
          error: { code: -32000, message: "This app was disconnected." },
          id: null,
        },
        {
          status: 401,
          headers: {
            "WWW-Authenticate": `Bearer error="invalid_token", resource_metadata="${METADATA_URL}"`,
          },
        },
      );
    }

    return createMcpHandler(() => createExpenseMcpServer(client)).fetch(
      request,
    );
  },
  {
    resource: mcpResource,
    requiredScopes: [MCP_SCOPES.read],
    challengeScopes: Object.values(MCP_SCOPES),
  },
);
