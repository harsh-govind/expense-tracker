import assert from "node:assert/strict";
import { test } from "node:test";

import {
  formatCompactMoney,
  formatMoney,
  parseMoney,
  toMoneyInput,
} from "@/lib/money/money";

test("parses typed amounts into paise", () => {
  assert.equal(parseMoney("1,234.5"), 123_450);
  assert.equal(parseMoney("0.07"), 7);
  assert.equal(parseMoney(".5"), 50);
  assert.equal(parseMoney("10000"), 1_000_000);
});

test("refuses anything that is not an amount", () => {
  for (const value of ["", ".", "-5", "1.234", "abc", "99999999999999"]) {
    assert.equal(parseMoney(value), null);
  }
});

test("formats in Indian digit groups", () => {
  assert.equal(formatMoney(12_345_600), "₹1,23,456");
  assert.equal(formatMoney(1050), "₹10.50");
  assert.equal(formatCompactMoney(12_345_600), "₹1.2L");
  assert.equal(toMoneyInput(1050), "10.50");
});
