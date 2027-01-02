import assert from "node:assert/strict";
import { test } from "node:test";

import { mapRows, readImportCsv } from "@/lib/mcp/mcp-import";

test("reads every column, in any order", () => {
  assert.deepEqual(
    readImportCsv(`Date,Time,Type,Title,Amount,Account,To account,Category,Tags,Note
2026-12-01,18:45,expense,Lunch,"1,250.50",HDFC,,Food,"dime, emi","RRN 123, ""paid""
second line"
2026-12-02,,TRANSFER,Card bill,₹500,HDFC,ICICI Coral,,dime;card,
2026-12-03,,,Chai,20`),
    [
      {
        date: "2026-12-01",
        time: "18:45",
        type: "EXPENSE",
        title: "Lunch",
        amount: 1250.5,
        account: "HDFC",
        category: "Food",
        tags: ["dime", "emi"],
        note: 'RRN 123, "paid"\nsecond line',
      },
      {
        date: "2026-12-02",
        type: "TRANSFER",
        title: "Card bill",
        amount: 500,
        account: "HDFC",
        to_account: "ICICI Coral",
        tags: ["dime", "card"],
      },
      {
        date: "2026-12-03",
        type: "EXPENSE",
        title: "Chai",
        amount: 20,
        tags: [],
      },
    ],
  );
});

test("says which rows are wrong", () => {
  assert.throws(
    () =>
      readImportCsv(
        "date,amount,title\n2026-12-01,5,ok\n2026-02-31,5,bad date\n2026-12-01,-5,minus\n2026-12-01,0,zero\n2026-12-01,5,a,b",
      ),
    /Row 2: date: .*\nRows 3, 4: amount: .*\nRow 5: More cells/,
  );
});

test("a time must be 24-hour", () => {
  assert.throws(
    () => readImportCsv("date,time,amount,title\n2026-12-01,6:45 pm,5,a"),
    /Row 1: time: Use 24-hour/,
  );
});

test("refuses columns it would have to drop", () => {
  assert.throws(
    () => readImportCsv("date,amount,title,paid by\n2026-12-01,5,a,Riya"),
    /Not known: paid_by/,
  );
  assert.throws(
    () => readImportCsv("date,amount,title,title\n2026-12-01,5,a,b"),
    /at most once/,
  );
  assert.throws(() => readImportCsv("2026-12-01,5,a"), /header row/);
  assert.throws(() => readImportCsv("date,amount,title"), /1 to 2000 rows/);
});

test("unexpected errors aren't hidden", () => {
  assert.throws(
    () =>
      mapRows([1], () => {
        throw new TypeError("bug");
      }),
    TypeError,
  );
});
