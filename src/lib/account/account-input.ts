import {
  ACCOUNT_NAME_LENGTH,
  ACCOUNT_TYPE_NAMES,
} from "@/constants/account/account.constants";
import { parseTone } from "@/lib/icon/icon-input";
import { parseAmount, parseId, parseText, toFields } from "@/lib/input/input";
import { MAX_AMOUNT } from "@/lib/money/money";
import type { AccountInput } from "@/types/account/account.types";
import type { ParseResult } from "@/types/action/action.types";

export function parseAccountInput(input: unknown): ParseResult<AccountInput> {
  const fields = toFields(input);
  const name = parseText(fields.name, ACCOUNT_NAME_LENGTH);
  const type = ACCOUNT_TYPE_NAMES.find((option) => option === fields.type);
  const lastFour = parseText(fields.lastFour, 4);
  const linkedAccountId = parseId(fields.linkedAccountId);
  const opening = fields.openingBalance;

  if (!name || !type) {
    return { ok: false, error: "Give the account a name." };
  }

  if (lastFour && !/^\d{4}$/.test(lastFour)) {
    return { ok: false, error: "Enter the last 4 digits only." };
  }

  if (type === "DEBIT_CARD" && !linkedAccountId) {
    return { ok: false, error: "Pick the bank account this card uses." };
  }

  if (
    type !== "DEBIT_CARD" &&
    (!Number.isSafeInteger(opening) || Math.abs(Number(opening)) > MAX_AMOUNT)
  ) {
    return { ok: false, error: "Enter a valid balance." };
  }

  return {
    ok: true,
    value: {
      name,
      type,
      tone: parseTone(fields.tone),
      lastFour: lastFour || null,
      openingBalance: type === "DEBIT_CARD" ? 0 : Number(opening),
      creditLimit:
        type === "CREDIT_CARD" ? parseAmount(fields.creditLimit) : null,
      linkedAccountId: type === "DEBIT_CARD" ? linkedAccountId : null,
    },
  };
}
