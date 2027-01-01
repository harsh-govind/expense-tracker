import assert from "node:assert/strict";
import { test } from "node:test";

import { getCardDates } from "@/lib/account/card-cycle";

test("the due date follows the last closed statement", () => {
  assert.deepEqual(getCardDates(18, 5, "2027-01-20"), {
    statementOn: "2027-01-18",
    dueOn: "2027-02-05",
    nextStatementOn: "2027-02-18",
  });
  assert.deepEqual(getCardDates(18, 5, "2027-01-18"), {
    statementOn: "2026-12-18",
    dueOn: "2027-01-05",
    nextStatementOn: "2027-01-18",
  });
});

test("a due day later in the same month works", () => {
  assert.equal(getCardDates(2, 20, "2027-01-10").dueOn, "2027-01-20");
});

test("the 31st becomes the last day of short months", () => {
  assert.deepEqual(getCardDates(31, 20, "2027-03-05"), {
    statementOn: "2027-02-28",
    dueOn: "2027-03-20",
    nextStatementOn: "2027-03-31",
  });
});
