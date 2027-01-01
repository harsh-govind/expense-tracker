import assert from "node:assert/strict";
import { test } from "node:test";

import { readPdfStatement } from "@/lib/data/pdf-statement";

function line(...cells: [string, number][]) {
  return { cells: cells.map(([text, x]) => ({ text, x })) };
}

test("the running balance decides money in and out", () => {
  const table = readPdfStatement([
    line(["Statement of account", 100]),
    line(["Opening Balance", 50], ["10,000.00", 500]),
    line(
      ["01/12/26", 40],
      ["UPI-SWIGGY", 90],
      ["450.00", 300],
      ["9,550.00", 500],
    ),
    line(["8871@ybl BLR", 90]),
    line(
      ["02/12/26", 40],
      ["SALARY", 90],
      ["80,000.00", 400],
      ["89,550.00", 500],
    ),
    line(["Page 1 of 2", 300]),
    line(
      ["03-Dec-2026", 40],
      ["ATM", 90],
      ["2,000.00", 300],
      ["87,550.00", 500],
    ),
  ]);
  assert.deepEqual(table?.rows, [
    ["2026-12-01", "UPI-SWIGGY 8871@ybl BLR", "450.00", ""],
    ["2026-12-02", "SALARY", "", "80000.00"],
    ["2026-12-03", "ATM", "2000.00", ""],
  ]);
});

test("a description centred on its date stays with it", () => {
  const block = (startsBlock: boolean, ...cells: [string, number][]) => ({
    ...line(...cells),
    startsBlock,
  });
  const table = readPdfStatement([
    block(true, ["UPI-SWIGGY", 90]),
    block(
      false,
      ["01/12/26", 40],
      ["BLR", 90],
      ["01/12/26", 200],
      ["450.00", 300],
      ["100.00", 500],
    ),
    block(false, ["REF 1", 90]),
    block(
      true,
      ["02/12/26", 40],
      ["CAB", 90],
      ["02/12/26", 200],
      ["50.00", 300],
      ["50.00", 500],
    ),
    block(true, ["Thank you for banking with us", 90]),
  ]);
  assert.deepEqual(
    table?.rows.map((row) => row[1]),
    ["UPI-SWIGGY BLR REF 1", "CAB"],
  );
});

test("a missing opening balance falls back to the column", () => {
  const table = readPdfStatement([
    line(
      ["01/12/26", 40],
      ["First in", 90],
      ["500.00", 400],
      ["1,500.00", 500],
    ),
    line(["02/12/26", 40], ["Out", 90], ["100.00", 300], ["1,400.00", 500]),
    line(["03/12/26", 40], ["In", 90], ["200.00", 401], ["1,600.00", 500]),
  ]);
  assert.deepEqual(
    table?.rows.map((row) => (row[2] ? "out" : "in")),
    ["in", "out", "in"],
  );
});

test("newest first statements work too", () => {
  const table = readPdfStatement([
    line(["03/12/26", 40], ["Out", 90], ["100.00", 300], ["1,400.00", 500]),
    line(["02/12/26", 40], ["In", 90], ["500.00", 400], ["1,500.00", 500]),
    line(["01/12/26", 40], ["Out", 90], ["50.00", 300], ["1,000.00", 500]),
  ]);
  assert.deepEqual(
    table?.rows.map((row) => (row[2] ? "out" : "in")),
    ["out", "in", "out"],
  );
});

test("card statements use the Cr mark", () => {
  const table = readPdfStatement([
    line(["15/12/2026", 40], ["AMAZON", 90], ["1,299.00", 400]),
    line(
      ["18/12/2026", 40],
      ["PAYMENT RECEIVED", 90],
      ["5,000.00", 400],
      ["Cr", 420],
    ),
  ]);
  assert.deepEqual(table?.rows, [
    ["2026-12-15", "AMAZON", "1299.00", ""],
    ["2026-12-18", "PAYMENT RECEIVED", "", "5000.00"],
  ]);
});

test("a PDF without transactions is refused", () => {
  assert.equal(readPdfStatement([line(["Hello", 10])]), null);
});
