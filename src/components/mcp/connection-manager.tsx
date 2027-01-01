"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { PageHeader } from "@/components/layout/page-header";
import { McpLogList } from "@/components/mcp/mcp-log-list";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CopyField } from "@/components/ui/copy-field";
import { PlainButton } from "@/components/ui/plain-button";
import { Segmented } from "@/components/ui/segmented";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { MCP_LOG_DAYS, MCP_LOG_FILTERS } from "@/constants/mcp/mcp.constants";
import { useAction } from "@/hooks/ui/use-action";
import { formatMoment } from "@/lib/date/date";
import { clearMcpLogsAction, disconnectMcpAction } from "@/lib/mcp/mcp-actions";
import type { ConnectionManagerProps } from "@/types/mcp/mcp.types";

export function ConnectionManager({
  url,
  connections,
  logs,
  filter,
  moreHref,
}: ConnectionManagerProps) {
  const router = useRouter();
  const { isPending, run, confirmation } = useAction();

  return (
    <>
      <PageHeader title="Connections" backHref={APP_ROUTES.settings} />
      <Card title="Connect Claude">
        <p className="text-sm text-secondary">
          Ask Claude to add expenses, split bills, check budgets and more. In
          Claude, open Settings, then Connectors, add a custom connector and
          paste this address.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4">
          <CopyField label="Address" value={url} />
          <CopyField
            label="Or in Claude Code"
            value={`claude mcp add --transport http expense-tracker ${url}`}
          />
        </div>
        <p className="mt-3 text-[13px] text-subtle">
          You sign in here and choose what it can do. Any other app that
          supports MCP works too.
        </p>
      </Card>

      <Card title="Connected apps">
        {connections.length ? (
          <ul className="-my-1 divide-y">
            {connections.map((connection) => (
              <li
                key={connection.clientId}
                className="flex items-center gap-3 py-3"
              >
                <span className="grid min-w-0 flex-1">
                  <span className="truncate text-[15px] font-medium">
                    {connection.name}
                  </span>
                  <span className="text-[13px] text-subtle">
                    {connection.canWrite
                      ? "Can view and change"
                      : "Can only view"}
                    {" · "}
                    {connection.lastUsedAt
                      ? `Last used ${formatMoment(connection.lastUsedAt)}`
                      : `Connected ${formatMoment(connection.connectedAt)}`}
                  </span>
                </span>
                <Button
                  variant="secondary"
                  disabled={isPending}
                  onClick={() =>
                    run(
                      () => disconnectMcpAction(connection.clientId),
                      undefined,
                      `Disconnect ${connection.name}? It loses access right away.`,
                      "Disconnect",
                    )
                  }
                >
                  Disconnect
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-secondary">Nothing is connected yet.</p>
        )}
      </Card>

      <Card
        title="Log"
        action={
          logs.length ? (
            <PlainButton
              disabled={isPending}
              onClick={() =>
                run(
                  clearMcpLogsAction,
                  undefined,
                  "Clear the whole log? Your entries stay.",
                  "Clear",
                )
              }
              className="text-sm font-medium text-secondary underline underline-offset-4"
            >
              Clear
            </PlainButton>
          ) : null
        }
      >
        <div className="mb-3">
          <Segmented
            label="Show"
            value={filter}
            options={MCP_LOG_FILTERS}
            onChange={(next) =>
              router.replace(
                next === "all"
                  ? APP_ROUTES.connections
                  : `${APP_ROUTES.connections}?show=${next}`,
                { scroll: false },
              )
            }
          />
        </div>
        {logs.length ? (
          <McpLogList logs={logs} />
        ) : (
          <EmptyState
            title="Nothing here"
            description={`Everything connected apps do shows up here for ${MCP_LOG_DAYS} days.`}
          />
        )}
        {moreHref ? (
          <Link
            href={moreHref}
            scroll={false}
            className={`${buttonClassName("secondary")} mt-3 w-full`}
          >
            Show more
          </Link>
        ) : null}
      </Card>
      <ConfirmDialog {...confirmation} />
    </>
  );
}
