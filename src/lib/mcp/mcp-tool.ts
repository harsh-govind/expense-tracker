import { z } from "zod";

import { TIME_PATTERN } from "@/lib/date/date";
import { MAX_AMOUNT } from "@/lib/money/money";
import type {
  McpContent,
  McpTool,
  McpToolDefinition,
} from "@/types/mcp/mcp.types";

export class McpToolError extends Error {}

export class McpFile {
  constructor(readonly content: McpContent) {}
}

export function defineTool<Input extends z.ZodObject>(
  tool: McpToolDefinition<Input>,
): McpTool {
  return {
    ...tool,
    run: (userId, input) => tool.run(userId, tool.input.parse(input)),
  };
}

export function unwrap<Result extends { ok: boolean }>(
  result: Result,
): Extract<Result, { ok: true }> {
  if (!result.ok) {
    throw new McpToolError(
      "error" in result ? String(result.error) : "That didn't work.",
    );
  }

  return result as Extract<Result, { ok: true }>;
}

export function pick<Item extends { id: string; name: string }>(
  items: Item[],
  reference: string,
  label: string,
): Item {
  const text = reference.trim().toLowerCase();
  const matches = items.filter(({ name }) => name.toLowerCase() === text);
  const found =
    items.find(({ id }) => id === reference) ??
    (matches.length === 1 ? matches[0] : null);

  if (found) {
    return found;
  }

  throw new McpToolError(
    matches.length
      ? `More than one ${label} is called "${reference}". Use its id.`
      : `No ${label} called "${reference}". You have: ${items.map(({ name }) => name).join(", ") || "none"}.`,
  );
}

export function toPaise(rupees: number) {
  return Math.round(rupees * 100);
}

export function toRupees(paise: number) {
  return paise / 100;
}

const MAX_RUPEES = toRupees(MAX_AMOUNT);

export const amountSchema = z
  .number()
  .positive()
  .max(MAX_RUPEES)
  .describe("Rupees, for example 250.5");

export const balanceSchema = z.number().min(-MAX_RUPEES).max(MAX_RUPEES);

export const dateSchema = z.iso.date().describe("YYYY-MM-DD");

export const timeSchema = z
  .string()
  .regex(TIME_PATTERN, "Use 24-hour HH:MM, like 09:05")
  .describe("24-hour HH:MM, India time");

export const referenceSchema = z.string().min(1).max(80);

export const idSchema = z.string().min(1).max(64);
