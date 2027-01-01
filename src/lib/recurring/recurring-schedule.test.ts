import assert from "node:assert/strict";
import { test } from "node:test";

import {
  getOccurrenceAfter,
  getOccurrenceFrom,
} from "@/lib/recurring/recurring-schedule";
import type { RecurringSchedule } from "@/types/recurring/recurring.types";

const rent: RecurringSchedule = {
  period: "MONTHLY",
  startsOn: "2027-01-31",
  endsOn: "2027-04-15",
};

test("month ends are kept and the end date stops it", () => {
  assert.equal(getOccurrenceAfter(rent, "2027-01-31"), "2027-02-28");
  assert.equal(getOccurrenceAfter(rent, "2027-02-28"), "2027-03-31");
  assert.equal(getOccurrenceAfter(rent, "2027-03-31"), null);
});

test("finds the first date on or after a day", () => {
  assert.equal(getOccurrenceFrom(rent, "2026-12-01"), "2027-01-31");
  assert.equal(getOccurrenceFrom(rent, "2027-02-01"), "2027-02-28");
  assert.equal(getOccurrenceFrom(rent, "2027-02-28"), "2027-02-28");
  assert.equal(getOccurrenceFrom(rent, "2027-04-01"), null);
  assert.equal(
    getOccurrenceFrom(
      { ...rent, period: "WEEKLY", endsOn: null },
      "2027-02-08",
    ),
    "2027-02-14",
  );
});
