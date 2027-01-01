import assert from "node:assert/strict";
import { test } from "node:test";

import { fromCalendarDate, toCalendarDate } from "./date";

test("calendar dates keep the same day both ways", () => {
  for (const key of ["2027-01-01", "2028-02-29", "2026-12-31"]) {
    assert.equal(fromCalendarDate(toCalendarDate(key)), key);
  }
});
