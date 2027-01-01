import assert from "node:assert/strict";
import { test } from "node:test";

import { parseCsv, toCsv } from "@/lib/data/csv";
import {
  detectColumns,
  parseStatementDate,
  readStatement,
} from "@/lib/data/statement";

function read(text: string) {
  const table = parseCsv(text);
  assert.ok(table);
  return readStatement(table, detectColumns(table.header));
}

test("reads a bank statement with lines above the table", () => {
  const { rows, skipped } = read(`HDFC BANK Ltd.
Statement of account
Date,Narration,Chq./Ref.No.,Value Dt,Withdrawal Amt.,Deposit Amt.,Closing Balance
01/12/26,"UPI-SWIGGY, BLR",0001,01/12/26,"1,250.50",,48749.50
05/12/26,SALARY,0002,05/12/26,,"80,000.00",128749.50
,Total,,,1250.50,80000,
`);
  assert.deepEqual(rows, [
    { date: "2026-12-01", title: "UPI-SWIGGY, BLR", amount: 125050, type: "EXPENSE" },
    { date: "2026-12-05", title: "SALARY", amount: 8000000, type: "INCOME" },
  ]);
  assert.equal(skipped, 1);
});

test("reads one amount column with a direction, a suffix or a sign", () => {
  assert.deepEqual(
    read(
      "Date;Description;Amount;Type\n2026-12-01;Cab;250;DR\n2026-12-02;Refund;100;CR",
    ).rows.map(({ type, amount }) => [type, amount]),
    [
      ["EXPENSE", 25000],
      ["INCOME", 10000],
    ],
  );
  assert.deepEqual(
    read(
      "Date,Details,Amount (INR)\n01 Dec 2026,Amazon,999.00 Dr\n02 Dec 2026,Payment,500 Cr\n03 Dec 2026,Zomato,300",
    ).rows.map(({ type }) => type),
    ["EXPENSE", "INCOME", "EXPENSE"],
  );
  assert.deepEqual(
    read(
      "Transaction Date\tMerchant\tAmount\n1-Dec-26\tUber\t-120\n2-Dec-26\tRefund\t50",
    ).rows.map(({ type }) => type),
    ["EXPENSE", "INCOME"],
  );
});

test("dates are day first", () => {
  assert.equal(parseStatementDate("03/04/2026"), "2026-04-03");
  assert.equal(parseStatementDate("3-Apr-26"), "2026-04-03");
  assert.equal(parseStatementDate("2026-04-03 10:20"), "2026-04-03");
  assert.equal(parseStatementDate("31/02/2026"), null);
  assert.equal(parseStatementDate("Opening"), null);
});

test("files without a date column are refused", () => {
  assert.equal(parseCsv("a,b,c\n1,2,3"), null);
});

test("exports can't run formulas in a spreadsheet", () => {
  assert.equal(
    toCsv([["=1+1", 'say "hi"', -5]]),
    "﻿'=1+1,\"say \"\"hi\"\"\",-5\r\n",
  );
});
