import assert from "node:assert/strict";
import { test } from "node:test";

import { describeDevice } from "@/lib/history/history-device";
import {
  countLines,
  diffSnapshots,
  getDiffLines,
} from "@/lib/history/history-diff";
import {
  parseHistoryFilters,
  toHistoryQuery,
} from "@/lib/history/history-filters";
import type { HistorySnapshot } from "@/types/history/history.types";

const before: HistorySnapshot = {
  title: "Lunch",
  fields: [
    ["Title", "Lunch"],
    ["Amount", "₹100"],
    ["Tags", ["#a", "#b", "#c"]],
    ["Note", null],
  ],
};

test("only fields that changed are kept", () => {
  const after: HistorySnapshot = {
    title: "Lunch",
    fields: [
      ["Title", "Lunch"],
      ["Amount", "₹120"],
      ["Tags", ["#a", "#c", "#d"]],
      ["Note", "with Riya"],
    ],
  };
  const changes = diffSnapshots(before, after);
  assert.deepEqual(
    changes.map(({ field }) => field),
    ["Amount", "Tags", "Note"],
  );
  assert.deepEqual(countLines(changes), { added: 3, removed: 2 });
  assert.deepEqual(diffSnapshots(before, before), []);
});

test("adding and deleting keep every value", () => {
  assert.deepEqual(countLines(diffSnapshots(null, before)), {
    added: 5,
    removed: 0,
  });
  assert.deepEqual(countLines(diffSnapshots(before, null)), {
    added: 0,
    removed: 5,
  });
});

test("lists show what stayed, went and came", () => {
  const lines = getDiffLines({
    field: "Tags",
    before: ["#a", "#b", "#c"],
    after: ["#a", "#c", "#d"],
  });
  assert.deepEqual(
    lines.map(({ kind, parts }) => `${kind} ${parts[0].text}`),
    ["same #a", "removed #b", "same #c", "added #d"],
  );
});

test("text highlights only the words that changed", () => {
  const [removed, added] = getDiffLines({
    field: "Note",
    before: "dinner with Riya",
    after: "lunch with Riya",
  });
  const marked = (line: typeof removed) =>
    line.parts.filter(({ isChanged }) => isChanged).map(({ text }) => text);
  const text = (line: typeof removed) =>
    line.parts.map((part) => part.text).join("");
  assert.deepEqual(marked(removed), ["dinner"]);
  assert.deepEqual(marked(added), ["lunch"]);
  assert.equal(text(removed), "dinner with Riya");
  assert.equal(text(added), "lunch with Riya");
});

test("devices get a readable name", () => {
  assert.equal(
    describeDevice(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
    ),
    "Safari on iPhone",
  );
  assert.equal(
    describeDevice(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
    ),
    "Chrome on Mac",
  );
  assert.equal(describeDevice("curl/8"), null);
});

test("filters survive a round trip and ignore bad values", () => {
  const params = {
    q: "goa",
    area: "ENTRY",
    source: "connected",
    day: "2027-01-02",
  };
  const query = toHistoryQuery(parseHistoryFilters(params));
  assert.equal(query, "?q=goa&area=ENTRY&source=connected&day=2027-01-02");
  assert.equal(
    toHistoryQuery(parseHistoryFilters({ area: "toString", day: "x" })),
    "",
  );
});
