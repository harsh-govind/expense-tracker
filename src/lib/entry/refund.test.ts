import assert from "node:assert/strict";
import { test } from "node:test";

import { getRefundShare } from "@/lib/entry/refund";

test("a refund takes off what came back", () => {
  assert.equal(getRefundShare(100_000, 100_000, 100_000), 100_000);
  assert.equal(getRefundShare(33_333, 100_000, 100_000), 33_333);
});

test("a split expense takes off only my part of the refund", () => {
  assert.equal(getRefundShare(100_000, 100_000, 50_000), 50_000);
  assert.equal(getRefundShare(40_000, 100_000, 25_000), 10_000);
  assert.equal(getRefundShare(40_000, 100_000, 0), 0);
});

test("a refund never takes off more than my share", () => {
  assert.equal(getRefundShare(150_000, 100_000, 100_000), 100_000);
  assert.equal(getRefundShare(100, 0, 0), 0);
});
