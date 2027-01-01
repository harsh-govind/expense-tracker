import assert from "node:assert/strict";
import { test } from "node:test";

import { addLimits, getLimitOwners } from "@/lib/account/shared-limit";

function card(id: string, balance: number, extra = {}) {
  return {
    id,
    name: id,
    type: "CREDIT_CARD" as const,
    tone: "blue" as const,
    lastFour: null,
    openingBalance: 0,
    creditLimit: null,
    statementDay: null,
    dueDay: null,
    linkedAccountId: null,
    limitAccountId: null,
    balance,
    isArchived: false,
    ...extra,
  };
}

test("cards sharing a limit both show what's left of it", () => {
  const [main, second, other] = addLimits([
    card("main", -3000, { creditLimit: 10000 }),
    card("second", -2000, { limitAccountId: "main" }),
    card("other", -500, { creditLimit: 1000 }),
  ]);
  assert.equal(main.limitLeft, 5000);
  assert.equal(second.limitLeft, 5000);
  assert.ok(main.isLimitShared && second.isLimitShared);
  assert.equal(other.limitLeft, 500);
  assert.equal(other.isLimitShared, false);
});

test("an overpaid or removed card doesn't change the shared limit", () => {
  const [main] = addLimits([
    card("main", -3000, { creditLimit: 10000 }),
    card("second", 700, { limitAccountId: "main" }),
    card("gone", -900, { limitAccountId: "main", isArchived: true }),
  ]);
  assert.equal(main.limitLeft, 7000);
});

test("a limit can only be shared with the card that owns it", () => {
  const cards = addLimits([
    card("main", 0, { creditLimit: 10000 }),
    card("second", 0, { limitAccountId: "main" }),
    card("other", 0),
  ]);
  const ids = (id: string | null) =>
    getLimitOwners(cards, id).map((item) => item.id);
  assert.deepEqual(ids(null), ["main", "other"]);
  assert.deepEqual(ids("main"), []);
  assert.deepEqual(ids("second"), ["main", "other"]);
});
