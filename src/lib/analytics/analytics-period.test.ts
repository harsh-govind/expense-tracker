import assert from "node:assert/strict";
import { test } from "node:test";

import { parseAnalyticsPeriod } from "@/lib/analytics/analytics-period";

test("the current month compares with the same days last month", () => {
  const period = parseAnalyticsPeriod({}, "2027-01-10");
  assert.equal(period.start, "2027-01-01");
  assert.equal(period.end, "2027-02-01");
  assert.equal(period.previousStart, "2026-12-01");
  assert.equal(period.previousEnd, "2026-12-11");
  assert.equal(period.nextHref, null);
});

test("a long month never compares past the end of a short one", () => {
  const period = parseAnalyticsPeriod({}, "2027-03-31");
  assert.equal(period.previousEnd, "2027-03-01");
});

test("a past month compares with the whole month before it", () => {
  const period = parseAnalyticsPeriod({ month: "2026-11" }, "2027-01-10");
  assert.equal(period.previousStart, "2026-10-01");
  assert.equal(period.previousEnd, "2026-11-01");
});

test("leap day and bad values fall back safely", () => {
  assert.equal(
    parseAnalyticsPeriod({ year: "2028" }, "2028-02-29").previousEnd,
    "2027-03-01",
  );
  assert.equal(
    parseAnalyticsPeriod({ month: "nope" }, "2027-01-10").value,
    "2027-01",
  );
});
