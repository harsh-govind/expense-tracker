import type { z } from "zod";

import type { MCP_LOG_FILTERS } from "@/constants/mcp/mcp.constants";

export type McpToolKind = "read" | "add" | "change" | "remove";

export type McpContent =
  | { type: "text"; text: string }
  | { type: "image"; data: string; mimeType: string }
  | {
      type: "resource";
      resource: { uri: string; mimeType: string; blob: string };
    };

export interface McpTool {
  name: string;
  title: string;
  description: string;
  kind: McpToolKind;
  input: z.ZodObject;
  run: (userId: string, input: unknown) => Promise<unknown>;
}

export interface McpToolDefinition<Input extends z.ZodObject>
  extends Omit<McpTool, "input" | "run"> {
  input: Input;
  run: (userId: string, input: z.infer<Input>) => Promise<unknown>;
}

export interface McpClaims {
  sub?: string;
  iat?: number;
  azp?: unknown;
  scope?: unknown;
}

export interface McpClient {
  userId: string;
  clientId: string;
  clientName: string;
  canWrite: boolean;
}

export type McpLogFilter = (typeof MCP_LOG_FILTERS)[number]["value"];

export interface McpLogInput {
  tool: string;
  isChange: boolean;
  input: unknown;
  error: string | null;
  durationMs: number;
}

export interface McpLogView extends Omit<McpLogInput, "input"> {
  id: string;
  title: string;
  clientName: string;
  createdAt: string;
  input: string;
}

export interface McpConnection {
  clientId: string;
  name: string;
  canWrite: boolean;
  connectedAt: string;
  lastUsedAt: string | null;
}

export interface ConnectionManagerProps {
  url: string;
  connections: McpConnection[];
  logs: McpLogView[];
  filter: McpLogFilter;
  moreHref: string | null;
}

export interface McpLogListProps {
  logs: McpLogView[];
}

export interface ConsentFormProps {
  name: string;
  destination: string;
  email: string;
  scopes: string[];
}

export interface ConnectionsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export interface ConnectPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}
