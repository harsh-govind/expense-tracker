import type { PersonView } from "@/types/person/person.types";

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function searchPeople(people: PersonView[], query: string) {
  const text = normalize(query);
  const matches = people.filter(({ name }) => normalize(name).includes(text));

  return {
    matches,
    isNew: Boolean(text) && !matches.some(({ name }) => normalize(name) === text),
  };
}
