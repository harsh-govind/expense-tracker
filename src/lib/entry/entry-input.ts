import { TAG_NAME_LENGTH } from "@/constants/category/category.constants";
import {
  ENTRY_LIMITS,
  ENTRY_MAX_RESULTS,
  ENTRY_PAGE_SIZE,
  ENTRY_TYPES,
  SPLIT_MODES,
} from "@/constants/entry/entry.constants";
import {
  ATTACHMENT_KIND_LENGTH,
  ATTACHMENT_MAX_COUNT,
} from "@/constants/attachment/attachment.constants";
import { parseDateKey } from "@/lib/date/date";
import { parseAmount, parseId, parseText, toFields } from "@/lib/input/input";
import { splitAmount } from "@/lib/split/split";
import type { ParseResult } from "@/types/action/action.types";
import type {
  EntryFilters,
  EntryInput,
  EntryPrefill,
} from "@/types/entry/entry.types";
import type { SplitParticipant } from "@/types/split/split.types";

export function parseParticipants(value: unknown): SplitParticipant[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const participants = new Map<string | null, number>();

  for (const item of value.slice(0, ENTRY_LIMITS.participants)) {
    const fields = toFields(item);
    participants.set(parseId(fields.personId), parseAmount(fields.value) ?? 0);
  }

  return Array.from(participants, ([personId, amount]) => ({
    personId,
    value: amount,
  }));
}

export function parseTagName(value: unknown) {
  return parseText(value, TAG_NAME_LENGTH).replace(/^#+/, "").toLowerCase();
}

export function parseTags(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  const names = value.map(parseTagName).filter(Boolean);
  return [...new Set(names)].slice(0, ENTRY_LIMITS.tags);
}

function parseAttachments(value: unknown) {
  return Array.isArray(value)
    ? value.slice(0, ATTACHMENT_MAX_COUNT).flatMap((item) => {
        const fields = toFields(item);
        const id = parseId(fields.id);
        const kind =
          parseText(fields.kind, ATTACHMENT_KIND_LENGTH) || "Attachment";
        return id ? { id, kind } : [];
      })
    : null;
}

export function parseEntryInput(input: unknown): ParseResult<EntryInput> {
  const fields = toFields(input);
  const type = ENTRY_TYPES.find(({ value }) => value === fields.type)?.value;
  const amount = parseAmount(fields.amount);
  const date = parseDateKey(fields.date);

  if (!type || !amount) {
    return { ok: false, error: "Enter an amount." };
  }

  if (!date) {
    return { ok: false, error: "Pick a date." };
  }

  const paidById = type === "EXPENSE" ? parseId(fields.paidById) : null;
  const value: EntryInput = {
    type,
    amount,
    date,
    paidById,
    isRecord: fields.isRecord === true,
    title: parseText(fields.title, ENTRY_LIMITS.title),
    description: parseText(fields.description, ENTRY_LIMITS.description),
    accountId: paidById ? null : parseId(fields.accountId),
    toAccountId: type === "TRANSFER" ? parseId(fields.toAccountId) : null,
    categoryId: type === "TRANSFER" ? null : parseId(fields.categoryId),
    splitMode: null,
    shares: [],
    tags: parseTags(fields.tags),
    attachments: parseAttachments(fields.attachments),
  };

  if (!paidById && !value.accountId) {
    return { ok: false, error: "Pick an account." };
  }

  if (
    type === "TRANSFER" &&
    (!value.toAccountId || value.toAccountId === value.accountId)
  ) {
    return { ok: false, error: "Pick two different accounts." };
  }

  const participants = parseParticipants(fields.participants);
  const includesMe = participants.some(({ personId }) => personId === null);
  const isShared = participants.some(({ personId }) => personId !== null);

  if (paidById && !includesMe) {
    return {
      ok: false,
      error: "Include yourself in the split when someone else paid.",
    };
  }

  if (type === "EXPENSE" && (paidById || isShared)) {
    const mode =
      SPLIT_MODES.find((option) => option.value === fields.splitMode)?.value ??
      "EQUAL";
    const split = splitAmount(amount, mode, participants);

    if (!split.ok) {
      return split;
    }

    value.splitMode = mode;
    value.shares = split.shares.filter((share) => share.amount > 0);
  }

  return { ok: true, value };
}

export function parseEntryFilters(
  params: Record<string, string | string[] | undefined>,
): EntryFilters {
  const month = String(params.month ?? "");
  const limit = Number(params.limit);

  return {
    query: parseText(params.q, 80),
    type: ENTRY_TYPES.find(({ value }) => value === params.type)?.value ?? null,
    accountId: parseId(params.account),
    categoryId: parseId(params.category),
    tagId: parseId(params.tag),
    isRecord:
      params.record === "only" ? true : params.record === "none" ? false : null,
    month: parseDateKey(`${month}-01`) ? month : null,
    limit: Number.isInteger(limit)
      ? Math.min(Math.max(limit, ENTRY_PAGE_SIZE), ENTRY_MAX_RESULTS)
      : ENTRY_PAGE_SIZE,
  };
}

export function parseEntryPrefill(
  params: Record<string, string | string[] | undefined>,
): EntryPrefill {
  return {
    type:
      ENTRY_TYPES.find(({ value }) => value === params.type)?.value ??
      "EXPENSE",
    amount: parseAmount(Number(params.amount)),
    toAccountId: parseId(params.to),
  };
}
