import {
  PERSON_NAME_LENGTH,
  SETTLEMENT_NOTE_LENGTH,
} from "@/constants/person/person.constants";
import { parseDateKey } from "@/lib/date/date";
import { parseTone } from "@/lib/icon/icon-input";
import { parseAmount, parseId, parseText, toFields } from "@/lib/input/input";
import type { ParseResult } from "@/types/action/action.types";
import type { PersonInput, SettlementInput } from "@/types/person/person.types";

export function parsePersonInput(input: unknown): ParseResult<PersonInput> {
  const fields = toFields(input);
  const name = parseText(fields.name, PERSON_NAME_LENGTH);

  return name
    ? { ok: true, value: { name, tone: parseTone(fields.tone) } }
    : { ok: false, error: "Enter a name." };
}

export function parseSettlementInput(
  input: unknown,
): ParseResult<SettlementInput> {
  const fields = toFields(input);
  const personId = parseId(fields.personId);
  const amount = parseAmount(fields.amount);
  const date = parseDateKey(fields.date);

  if (!personId || !amount || !date) {
    return { ok: false, error: "Enter an amount and a date." };
  }

  return {
    ok: true,
    value: {
      personId,
      amount,
      date,
      direction: fields.direction === "PAID" ? "PAID" : "RECEIVED",
      note: parseText(fields.note, SETTLEMENT_NOTE_LENGTH),
      accountId: parseId(fields.accountId),
    },
  };
}
