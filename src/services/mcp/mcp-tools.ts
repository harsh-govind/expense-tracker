import "server-only";

import { BUDGET_TOOLS } from "@/services/mcp/mcp-budget-tools";
import { ENTRY_TOOLS } from "@/services/mcp/mcp-entry-tools";
import { DATA_TOOLS } from "@/services/mcp/mcp-data-tools";
import { GOAL_TOOLS } from "@/services/mcp/mcp-goal-tools";
import { HISTORY_TOOLS } from "@/services/mcp/mcp-history-tools";
import { OVERVIEW_TOOLS } from "@/services/mcp/mcp-overview-tools";
import { RECURRING_TOOLS } from "@/services/mcp/mcp-recurring-tools";
import {
  ACCOUNT_TOOLS,
  CATEGORY_TOOLS,
  PERSON_TOOLS,
} from "@/services/mcp/mcp-setup-tools";

export const MCP_TOOLS = [
  ...OVERVIEW_TOOLS,
  ...HISTORY_TOOLS,
  ...DATA_TOOLS,
  ...ENTRY_TOOLS,
  ...RECURRING_TOOLS,
  ...GOAL_TOOLS,
  ...PERSON_TOOLS,
  ...BUDGET_TOOLS,
  ...ACCOUNT_TOOLS,
  ...CATEGORY_TOOLS,
];

export function getToolTitle(name: string) {
  return MCP_TOOLS.find((tool) => tool.name === name)?.title ?? name;
}
