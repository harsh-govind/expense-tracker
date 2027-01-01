import assert from "node:assert/strict";
import { test } from "node:test";

import {
  getFilterChips,
  parseEntryFilters,
  parseSearch,
  toFilterParams,
} from "@/lib/entry/entry-filters";

test("filters survive a round trip through the address", () => {
  const params = {
    q: "chai -zomato",
    type: "EXPENSE",
    from: "2026-12-01",
    to: "2026-12-15",
    min: "99.50",
    max: "500",
    category: "a,b",
    account: "c",
    tag: "d",
    person: "p",
    attachment: "yes",
    record: "none",
    sort: "largest",
  };
  const filters = parseEntryFilters(params);
  assert.equal(filters.min, 9950);
  assert.deepEqual(filters.categoryIds, ["a", "b"]);
  assert.deepEqual(
    Object.fromEntries(new URLSearchParams(toFilterParams(filters))),
    params,
  );
  assert.equal(toFilterParams(parseEntryFilters({})), "");
});

test("a month becomes its first and last day", () => {
  const { from, to } = parseEntryFilters({ month: "2027-02" });
  assert.deepEqual([from, to], ["2027-02-01", "2027-02-28"]);
});

test("reversed ranges are swapped and junk is ignored", () => {
  const filters = parseEntryFilters({
    from: "2027-02-10",
    to: "2027-01-10",
    min: "50",
    max: "5",
    type: "x",
    sort: "x",
    month: "nope",
    category: " ,a,,a",
  });
  assert.deepEqual(
    [filters.from, filters.to, filters.min, filters.max],
    ["2027-01-10", "2027-02-10", 500, 5000],
  );
  assert.deepEqual(
    [filters.type, filters.sort, filters.categoryIds],
    [null, "newest", ["a"]],
  );
});

test("a minus leaves a word out, but only at its start", () => {
  assert.deepEqual(parseSearch(" upi-swiggy  -refund - "), {
    include: ["upi-swiggy", "-"],
    exclude: ["refund"],
  });
});

test("chips name each filter and remove only that one", () => {
  const filters = parseEntryFilters({
    month: "2026-12",
    category: "a,none",
    min: "100",
  });
  const chips = getFilterChips(filters, {
    accounts: [],
    categories: [{ id: "a", name: "Food" }],
    tags: [],
    people: [],
  } as unknown as Parameters<typeof getFilterChips>[1]);
  assert.deepEqual(
    chips.map(({ label }) => label),
    ["December 2026", "₹100 or more", "Food", "No category"],
  );
  assert.deepEqual(chips[2].without, { categoryIds: ["none"] });
});
