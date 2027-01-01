"use client";

import { Collapsible } from "@base-ui/react/collapsible";

import { Icon } from "@/components/icon/icon";
import { formatMoment } from "@/lib/date/date";
import type { McpLogListProps } from "@/types/mcp/mcp.types";

export function McpLogList({ logs }: McpLogListProps) {
  return (
    <ul className="-my-1 divide-y">
      {logs.map((log) => (
        <li key={log.id}>
          <Collapsible.Root>
            <Collapsible.Trigger className="group flex w-full items-center gap-3 py-3 text-left">
              <span className="grid min-w-0 flex-1">
                <span className="truncate text-[15px] font-medium">
                  {log.title}
                </span>
                <span className="truncate text-[13px] text-subtle">
                  {log.clientName} · {formatMoment(log.createdAt)}
                </span>
              </span>
              <span
                className={`shrink-0 text-[13px] ${log.error ? "text-negative" : "text-subtle"}`}
              >
                {log.error ? "Failed" : log.isChange ? "Changed" : "Read"}
              </span>
              <Icon
                name="next"
                className="size-4 text-subtle transition-transform group-data-panel-open:rotate-90"
              />
            </Collapsible.Trigger>
            <Collapsible.Panel className="grid grid-cols-1 gap-2 pb-3 text-[13px]">
              {log.error ? <p className="text-negative">{log.error}</p> : null}
              <pre className="max-h-64 overflow-auto rounded-xl bg-muted p-3 font-mono text-xs wrap-anywhere whitespace-pre-wrap">
                {log.input}
              </pre>
              <p className="text-subtle">
                {log.tool} · {log.durationMs} ms
              </p>
            </Collapsible.Panel>
          </Collapsible.Root>
        </li>
      ))}
    </ul>
  );
}
