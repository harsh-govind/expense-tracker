import assert from "node:assert/strict";
import { test } from "node:test";

import { parseEntryInput } from "@/lib/entry/entry-input";

const expense = {
  type: "EXPENSE",
  amount: 1_000_000,
  date: "2027-01-01",
  accountId: "cash",
};

test("a plain expense has no shares", () => {
  const result = parseEntryInput(expense);
  assert.ok(result.ok);
  assert.equal(result.value.splitMode, null);
  assert.deepEqual(result.value.shares, []);
});

test("an expense I paid is split by percent", () => {
  const result = parseEntryInput({
    ...expense,
    splitMode: "PERCENT",
    participants: [
      { personId: null, value: 2500 },
      { personId: "riya", value: 7500 },
    ],
  });
  assert.ok(result.ok);
  assert.deepEqual(
    result.value.shares.map((share) => share.amount),
    [250_000, 750_000],
  );
});

test("an expense someone else paid leaves my accounts alone", () => {
  const result = parseEntryInput({
    ...expense,
    paidById: "riya",
    splitMode: "EQUAL",
    participants: [{ personId: null }, { personId: "riya" }],
  });
  assert.ok(result.ok);
  assert.equal(result.value.accountId, null);
});

test("broken entries are refused", () => {
  const broken = [
    null,
    { ...expense, amount: -5 },
    { ...expense, amount: 10.5 },
    { ...expense, date: "2027-02-30" },
    { ...expense, time: "25:00" },
    { ...expense, accountId: null },
    { ...expense, type: "TRANSFER", toAccountId: "cash" },
    { ...expense, paidById: "riya", participants: [{ personId: "riya" }] },
  ];

  for (const input of broken) {
    assert.equal(parseEntryInput(input).ok, false);
  }
});

test("only income can be a refund", () => {
  const refund = { ...expense, refundOfId: "headphones" };
  const result = parseEntryInput({ ...refund, type: "INCOME" });
  assert.ok(result.ok);
  assert.equal(result.value.refundOfId, "headphones");
  assert.equal(parseEntryInput(refund).ok, false);
});

test("the time is optional", () => {
  for (const time of [undefined, null, "", "18:45"]) {
    const result = parseEntryInput({ ...expense, time });
    assert.ok(result.ok);
    assert.equal(result.value.time, time || null);
  }
});

test("tags are cleaned and deduplicated", () => {
  const result = parseEntryInput({ ...expense, tags: ["#Goa", "goa ", "", 4] });
  assert.ok(result.ok);
  assert.deepEqual(result.value.tags, ["goa"]);
});
