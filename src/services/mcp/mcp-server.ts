import "server-only";

import { McpServer } from "@modelcontextprotocol/server";
import { revalidatePath } from "next/cache";

import { APP_NAME } from "@/constants/app/app.constants";
import { MCP_INSTRUCTIONS } from "@/constants/mcp/mcp.constants";
import { McpFile, McpToolError } from "@/lib/mcp/mcp-tool";
import { runAsConnectedApp } from "@/services/history/history-actor";
import { MCP_TOOLS } from "@/services/mcp/mcp-tools";
import { writeMcpLog } from "@/services/mcp/mcp-log.service";
import type { McpClient, McpContent, McpTool } from "@/types/mcp/mcp.types";

const LOGGED_TEXT = 2000;

function redact(input: unknown) {
  return JSON.parse(
    JSON.stringify(input ?? {}, (_key, value) =>
      typeof value === "string" && value.length > LOGGED_TEXT
        ? `${value.slice(0, 40)}… (${value.length} characters)`
        : value,
    ),
  );
}

async function callTool(client: McpClient, tool: McpTool, input: unknown) {
  const startedAt = Date.now();
  const isChange = tool.kind !== "read";
  let error: string | null = null;
  let content: McpContent[] = [];

  try {
    const result = await runAsConnectedApp(client, () =>
      tool.run(client.userId, input),
    );
    content =
      result instanceof McpFile
        ? [result.content]
        : [{ type: "text", text: JSON.stringify(result) }];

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
    input: redact(input),
    error,
    durationMs: Date.now() - startedAt,
  }).catch((reason) => console.error("MCP log failed", reason));

  return {
    content: error ? [{ type: "text" as const, text: error }] : content,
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
