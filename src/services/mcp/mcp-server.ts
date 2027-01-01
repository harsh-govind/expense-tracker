import "server-only";

import { McpServer } from "@modelcontextprotocol/server";
import { revalidatePath } from "next/cache";

import { APP_NAME } from "@/constants/app/app.constants";
import { MCP_INSTRUCTIONS } from "@/constants/mcp/mcp.constants";
import { McpToolError } from "@/lib/mcp/mcp-tool";
import { runAsConnectedApp } from "@/services/history/history-actor";
import { MCP_TOOLS } from "@/services/mcp/mcp-tools";
import { writeMcpLog } from "@/services/mcp/mcp-log.service";
import type { McpClient, McpTool } from "@/types/mcp/mcp.types";

async function callTool(client: McpClient, tool: McpTool, input: unknown) {
  const startedAt = Date.now();
  const isChange = tool.kind !== "read";
  let error: string | null = null;
  let text = "";

  try {
    text = JSON.stringify(
      await runAsConnectedApp(client, () => tool.run(client.userId, input)),
    );

    if (isChange) {
      revalidatePath("/", "layout");
    }
  } catch (reason) {
    if (!(reason instanceof McpToolError)) {
      console.error(`MCP tool ${tool.name} failed`, reason);
    }

    error =
      reason instanceof McpToolError
        ? reason.message
        : "Something went wrong. Please try again.";
  }

  await writeMcpLog(client, {
    tool: tool.name,
    isChange,
    input,
    error,
    durationMs: Date.now() - startedAt,
  }).catch((reason) => console.error("MCP log failed", reason));

  return {
    content: [{ type: "text" as const, text: error ?? text }],
    isError: error !== null,
  };
}

export function createExpenseMcpServer(client: McpClient) {
  const server = new McpServer(
    { name: "expense-tracker", title: APP_NAME, version: "1.0.0" },
    { instructions: MCP_INSTRUCTIONS },
  );

  for (const tool of MCP_TOOLS) {
    if (tool.kind !== "read" && !client.canWrite) {
      continue;
    }

    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.input,
        annotations: {
          title: tool.title,
          readOnlyHint: tool.kind === "read",
          destructiveHint: tool.kind === "change" || tool.kind === "remove",
          idempotentHint: tool.kind !== "add",
          openWorldHint: false,
        },
      },
      (input) => callTool(client, tool, input),
    );
  }

  return server;
}
