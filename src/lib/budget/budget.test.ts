import assert from "node:assert/strict";
import { test } from "node:test";

import {
  formatBudgetRange,
  getBudgetRange,
  getBudgetState,
  getCurrentIndex,
} from "@/lib/budget/budget-period";
import {
  getBudgetPace,
  getBudgetPeriods,
  getBudgetStatus,
} from "@/lib/budget/budget-progress";
import type { BudgetRules } from "@/types/budget/budget.types";

const monthly: BudgetRules = {
  period: "MONTHLY",
  startsOn: "2027-01-01",
  endsOn: null,
  rollsOver: false,
  alertAt: 80,
  limits: [{ startsOn: "2027-01-01", amount: 1000 }],
};

function rangeOn(rules: BudgetRules, today: string) {
  const { start, end } = getBudgetRange(rules, getCurrentIndex(rules, today));
  return [start, end];
}

test("every day falls in exactly one period", () => {
  for (const period of ["WEEKLY", "MONTHLY", "QUARTERLY", "YEARLY"] as const) {
    for (const startsOn of ["2024-02-29", "2026-08-31", "2027-01-25"]) {
      const rules = { ...monthly, period, startsOn };

      for (let index = 0; index < 30; index += 1) {
        const { start, end } = getBudgetRange(rules, index);
        const last = new Date(Date.parse(end) - 86_400_000)
          .toISOString()
          .slice(0, 10);
        assert.equal(getCurrentIndex(rules, start), index);
        assert.equal(getCurrentIndex(rules, last), index);
        assert.equal(getBudgetRange(rules, index + 1).start, end);
      }
    }
  }
});

test("a monthly budget can follow a salary date", () => {
  const rules = { ...monthly, startsOn: "2026-12-25" };
  assert.deepEqual(rangeOn(rules, "2027-01-24"), ["2026-12-25", "2027-01-25"]);
  assert.deepEqual(rangeOn(rules, "2027-01-25"), ["2027-01-25", "2027-02-25"]);
});

test("the 31st uses the last day of short months", () => {
  const rules = { ...monthly, startsOn: "2027-01-31" };
  assert.deepEqual(rangeOn(rules, "2027-02-28"), ["2027-02-28", "2027-03-31"]);
});

test("an end date cuts the last period short", () => {
  const rules = { ...monthly, endsOn: "2027-02-10" };
  assert.deepEqual(rangeOn(rules, "2027-06-01"), ["2027-02-01", "2027-02-11"]);
  assert.equal(getBudgetState(rules, "2027-02-10"), "active");
  assert.equal(getBudgetState(rules, "2027-02-11"), "ended");
  assert.equal(getBudgetState(rules, "2026-12-31"), "upcoming");
});

test("periods have readable names", () => {
  const name = (rules: BudgetRules) =>
    formatBudgetRange(rules, getBudgetRange(rules, 0));
  assert.equal(name(monthly), "January 2027");
  assert.equal(name({ ...monthly, period: "YEARLY" }), "2027");
  assert.equal(
    name({ ...monthly, period: "ONCE", endsOn: "2027-01-07" }),
    "1 Jan – 7 Jan 2027",
  );
});

test("leftovers and overspending carry over only when asked", () => {
  const spent = new Map([
    ["2027-01-10", 400],
    ["2027-01-31", 200],
    ["2027-02-01", 1700],
    ["2027-03-05", 100],
  ]);
  const available = (rollsOver: boolean) =>
    getBudgetPeriods({ ...monthly, rollsOver }, spent, 0, 2).map((period) => [
      period.spent,
      period.available,
      period.status,
    ]);
  assert.deepEqual(available(false), [
    [600, 1000, "ok"],
    [1700, 1000, "over"],
    [100, 1000, "ok"],
  ]);
  assert.deepEqual(available(true), [
    [600, 1000, "ok"],
    [1700, 1400, "over"],
    [100, 700, "ok"],
  ]);
});

test("a new amount leaves earlier periods alone", () => {
  const limits = [
    { startsOn: "2027-02-01", amount: 2000 },
    { startsOn: "2027-01-01", amount: 1000 },
  ];
  assert.deepEqual(
    getBudgetPeriods({ ...monthly, limits }, new Map(), 0, 2).map(
      ({ limit }) => limit,
    ),
    [1000, 2000, 2000],
  );
});

test("the status follows the alert level", () => {
  assert.equal(getBudgetStatus(799, 1000, 80), "ok");
  assert.equal(getBudgetStatus(800, 1000, 80), "near");
  assert.equal(getBudgetStatus(1000, 1000, null), "ok");
  assert.equal(getBudgetStatus(1001, 1000, null), "over");
  assert.equal(getBudgetStatus(0, -500, 80), "ok");
  assert.equal(getBudgetStatus(1, -500, 80), "over");
});

test("the daily amount includes today", () => {
  const range = getBudgetRange(monthly, 0);
  const pace = getBudgetPace(range, 100_000, 210_000, "2027-01-11");
  assert.equal(pace.daysLeft, 21);
  assert.equal(pace.perDay, 10_000);
  assert.equal(getBudgetPace(range, 0, 1000, "2027-02-01").daysLeft, 0);
  assert.equal(getBudgetPace(range, 500, 500, "2027-01-02").projected, null);
});
