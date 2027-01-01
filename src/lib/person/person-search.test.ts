import assert from "node:assert/strict";
import { test } from "node:test";

import { searchPeople } from "@/lib/person/person-search";
import type { PersonView } from "@/types/person/person.types";

const people: PersonView[] = ["Riya Shah", "Zoë", "Aman"].map((name) => ({
  id: name,
  name,
  tone: "blue",
  balance: 0,
}));

function names(query: string) {
  return searchPeople(people, query).matches.map(({ name }) => name);
}

test("finds people by any part of their name", () => {
  assert.deepEqual(names("shah"), ["Riya Shah"]);
  assert.deepEqual(names("zoe"), ["Zoë"]);
  assert.deepEqual(names("  "), ["Riya Shah", "Zoë", "Aman"]);
});

test("offers to add only names that aren't there yet", () => {
  assert.equal(searchPeople(people, "riya").isNew, true);
  assert.equal(searchPeople(people, " riya  SHAH ").isNew, false);
  assert.equal(searchPeople(people, "").isNew, false);
});
