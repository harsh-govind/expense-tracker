import assert from "node:assert/strict";
import { test } from "node:test";

import { currentTime, fromCalendarDate, parseTime, toCalendarDate } from "./date";

test("calendar dates keep the same day both ways", () => {
  for (const key of ["2027-01-01", "2028-02-29", "2026-12-31"]) {
    assert.equal(fromCalendarDate(toCalendarDate(key)), key);
  }
});

test("times are 24-hour", () => {
  for (const time of ["00:00", "09:05", "23:59", currentTime()]) {
    assert.equal(parseTime(time), time);
  }

  for (const time of ["24:00", "9:05", "12:60", "12:30:00", "", null, 930]) {
    assert.equal(parseTime(time), null);
  }
});
