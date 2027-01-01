import "server-only";

import { z } from "zod";

import {
  HISTORY_ACTIONS,
  HISTORY_AREAS,
  HISTORY_SOURCES,
} from "@/constants/history/history.constants";
import { parseHistoryFilters } from "@/lib/history/history-filters";
import { dateSchema, defineTool, idSchema } from "@/lib/mcp/mcp-tool";
import { listHistory } from "@/services/history/history.service";
import type {
  HistoryActionName,
  HistoryArea,
} from "@/types/history/history.types";

export const HISTORY_TOOLS = [
  defineTool({
    name: "get_history",
    title: "Get the history",
    description:
      "Everything added, edited or deleted, with old and new values, plus sign-ins. Newest first. Deleted items keep their last values here, so you can add them again.",
    kind: "read",
    input: z.strictObject({
      query: z.string().max(80).optional().describe("Searches names"),
      area: z.enum(Object.keys(HISTORY_AREAS) as HistoryArea[]).optional(),
      action: z
        .enum(Object.keys(HISTORY_ACTIONS) as HistoryActionName[])
        .optional(),
      made_by: z.enum(HISTORY_SOURCES.map(({ value }) => value)).optional(),
      item_id: idSchema.optional().describe("Every change to one item"),
      day: dateSchema.optional(),
      limit: z.int().min(1).max(200).default(50),
    }),
    run: async (userId, input) => {
      const { events, hasMore } = await listHistory(userId, {
        ...parseHistoryFilters({
          q: input.query,
          area: input.area,
          action: input.action,
          source: input.made_by,
          item: input.item_id,
          day: input.day,
        }),
        limit: input.limit,
      });

      return {
        events: events.map((event) => ({
          action: event.action,
          area: event.area,
          item_id: event.itemId,
          name: event.title,
          changes: event.changes,
          made_by: event.source,
          device: event.device,
          at: event.createdAt,
        })),
        has_more: hasMore,
      };
    },
  }),
];
