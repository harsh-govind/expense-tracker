import { MAX_AMOUNT } from "@/lib/money/money";

export function toFields(input: unknown): Record<string, unknown> {
  return typeof input === "object" && input !== null && !Array.isArray(input)
    ? (input as Record<string, unknown>)
    : {};
}

export function parseText(value: unknown, maxLength: number) {
  return typeof value === "string"
    ? value.trim().replace(/\u0000/g, "").slice(0, maxLength)
    : "";
}

export function parseId(value: unknown) {
  return typeof value === "string" && value ? value.slice(0, 64) : null;
}

export function parseAmount(value: unknown) {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= MAX_AMOUNT
    ? value
    : null;
}
