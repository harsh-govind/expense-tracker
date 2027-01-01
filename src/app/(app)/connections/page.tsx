import type { Metadata } from "next";

import { ConnectionManager } from "@/components/mcp/connection-manager";
import { APP_ROUTES } from "@/constants/app/app.constants";
import {
  MCP_LOG_FILTERS,
  MCP_LOG_MAX_RESULTS,
  MCP_LOG_PAGE_SIZE,
} from "@/constants/mcp/mcp.constants";
import { mcpResource } from "@/lib/auth/auth";
import { requireUser } from "@/services/auth/session.service";
import { getMcpConnections } from "@/services/mcp/mcp-connection.service";
import { listMcpLogs } from "@/services/mcp/mcp-log.service";
import { getToolTitle } from "@/services/mcp/mcp-tools";
import type { ConnectionsPageProps } from "@/types/mcp/mcp.types";

export const metadata: Metadata = {
  title: "Connections",
};

export default async function ConnectionsPage({
  searchParams,
}: ConnectionsPageProps) {
  const [params, user] = await Promise.all([searchParams, requireUser()]);
  const filter =
    MCP_LOG_FILTERS.find(({ value }) => value === params.show)?.value ?? "all";
  const requested = Number(params.limit);
  const limit = Number.isInteger(requested)
    ? Math.min(Math.max(requested, MCP_LOG_PAGE_SIZE), MCP_LOG_MAX_RESULTS)
    : MCP_LOG_PAGE_SIZE;
  const [connections, { logs, hasMore }] = await Promise.all([
    getMcpConnections(user.id),
    listMcpLogs(user.id, filter, limit),
  ]);
  const more = new URLSearchParams({
    show: filter,
    limit: String(limit + MCP_LOG_PAGE_SIZE),
  });

  return (
    <ConnectionManager
      url={mcpResource}
      connections={connections}
      logs={logs.map((log) => ({
        ...log,
        title: getToolTitle(log.tool),
        input: JSON.stringify(log.input, null, 2),
      }))}
      filter={filter}
      moreHref={
        hasMore && limit < MCP_LOG_MAX_RESULTS
          ? `${APP_ROUTES.connections}?${more}`
          : null
      }
    />
  );
}
