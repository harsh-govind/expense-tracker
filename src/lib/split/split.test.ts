import assert from "node:assert/strict";
import { test } from "node:test";

import { splitAmount } from "@/lib/split/split";

function amounts(result: ReturnType<typeof splitAmount>) {
  assert.ok(result.ok);
  return result.shares.map((share) => share.amount);
}

test("equal split hands out the leftover paise", () => {
  const people = [null, "a", "b"].map((personId) => ({ personId, value: 0 }));
  assert.deepEqual(amounts(splitAmount(10_000, "EQUAL", people)), [
    3334, 3333, 3333,
  ]);
});

test("percent split always adds up to the total", () => {
  const people = [
    { personId: null, value: 3333 },
    { personId: "a", value: 3333 },
    { personId: "b", value: 3334 },
  ];
  const shares = amounts(splitAmount(1_000_001, "PERCENT", people));
  assert.equal(
    shares.reduce((all, share) => all + share, 0),
    1_000_001,
  );
});

test("percent split follows the shares", () => {
  const people = [
    { personId: null, value: 4000 },
    { personId: "a", value: 6000 },
  ];
  assert.deepEqual(amounts(splitAmount(1_000_000, "PERCENT", people)), [
    400_000, 600_000,
  ]);
});

test("splits that do not add up are refused", () => {
  const people = [
    { personId: null, value: 4000 },
    { personId: "a", value: 5000 },
  ];
  assert.equal(splitAmount(10_000, "PERCENT", people).ok, false);
  assert.equal(splitAmount(10_000, "EXACT", people).ok, false);
  assert.equal(splitAmount(10_000, "EQUAL", []).ok, false);
});
