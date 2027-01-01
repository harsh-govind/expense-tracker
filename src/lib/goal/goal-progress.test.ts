import assert from "node:assert/strict";
import { test } from "node:test";

import { getMonthlyNeed } from "@/lib/goal/goal-progress";

test("splits what's left over the months to go", () => {
  assert.equal(getMonthlyNeed(1_200_000, "2027-12-31", "2027-01-01"), 100_000);
  assert.equal(getMonthlyNeed(1_200_000, "2028-01-01", "2027-01-01"), 100_000);
  assert.equal(getMonthlyNeed(100_000, "2027-01-20", "2027-01-01"), 100_000);
  assert.equal(getMonthlyNeed(100_000, "2026-12-01", "2027-01-01"), null);
  assert.equal(getMonthlyNeed(0, "2027-12-31", "2027-01-01"), null);
  assert.equal(getMonthlyNeed(100_000, null, "2027-01-01"), null);
});
