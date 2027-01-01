import assert from "node:assert/strict";
import { test } from "node:test";

import { formatCompactMoney, formatMoney } from "@/lib/money/money";
import { splitAmounts } from "@/lib/money/money-text";

function hide(text: string) {
  return splitAmounts(text)
    .map((part) => (part.isAmount ? "*" : part.text))
    .join("");
}

test("finds every amount the app writes", () => {
  for (const amount of [0, 5, 1050, 12_345_600, -98_765, 1_234_567_890_12]) {
    assert.equal(hide(formatMoney(amount)), "*");
    assert.equal(hide(formatCompactMoney(amount)), "*");
  }
});

test("keeps the words around an amount", () => {
  assert.equal(hide("₹1,200, last day"), "*, last day");
  assert.equal(hide("₹10.50 over ₹500."), "* over *.");
  assert.equal(hide("80% used, 3 days left"), "80% used, 3 days left");
});
