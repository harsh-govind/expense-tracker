import type {
  DiffLine,
  DiffPart,
  HistoryChange,
  HistorySnapshot,
  HistoryValue,
} from "@/types/history/history.types";

const MAX_CELLS = 250_000;

function toLines(value: HistoryValue) {
  return value === null ? [] : [value].flat();
}

function isSame(a: HistoryValue, b: HistoryValue) {
  const left = toLines(a);
  const right = toLines(b);
  return (
    left.length === right.length &&
    left.every((line, index) => line === right[index])
  );
}

export function diffSnapshots(
  before: HistorySnapshot | null,
  after: HistorySnapshot | null,
): HistoryChange[] {
  const old = new Map(before?.fields);
  const next = new Map(after?.fields);

  return [...new Set([...old.keys(), ...next.keys()])]
    .map((field) => ({
      field,
      before: old.get(field) ?? null,
      after: next.get(field) ?? null,
    }))
    .filter((change) => !isSame(change.before, change.after));
}

function diffLists(before: string[], after: string[]) {
  if (before.length * after.length > MAX_CELLS) {
    return [
      ...before.map((text) => ({ kind: "removed" as const, text })),
      ...after.map((text) => ({ kind: "added" as const, text })),
    ];
  }

  const lengths = Array.from({ length: before.length + 1 }, () =>
    new Array<number>(after.length + 1).fill(0),
  );

  for (let i = before.length - 1; i >= 0; i -= 1) {
    for (let j = after.length - 1; j >= 0; j -= 1) {
      lengths[i][j] =
        before[i] === after[j]
          ? lengths[i + 1][j + 1] + 1
          : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }

  const result: { kind: DiffLine["kind"]; text: string }[] = [];
  let i = 0;
  let j = 0;

  while (i < before.length || j < after.length) {
    if (i < before.length && j < after.length && before[i] === after[j]) {
      result.push({ kind: "same", text: before[i] });
      i += 1;
      j += 1;
    } else if (
      i < before.length &&
      (j === after.length || lengths[i + 1][j] >= lengths[i][j + 1])
    ) {
      result.push({ kind: "removed", text: before[i] });
      i += 1;
    } else {
      result.push({ kind: "added", text: after[j] });
      j += 1;
    }
  }

  return result;
}

function toParts(
  words: ReturnType<typeof diffLists>,
  kind: "added" | "removed",
) {
  const parts: DiffPart[] = [];
  const hasSame = words.some(
    (word) => word.kind === "same" && word.text.trim(),
  );

  for (const word of words) {
    if (word.kind !== "same" && word.kind !== kind) {
      continue;
    }

    const isChanged = hasSame && word.kind === kind;
    const last = parts[parts.length - 1];

    if (last?.isChanged === isChanged) {
      last.text += word.text;
    } else {
      parts.push({ text: word.text, isChanged });
    }
  }

  return parts;
}

export function getDiffLines({ before, after }: HistoryChange): DiffLine[] {
  if (typeof before === "string" && typeof after === "string") {
    const words = diffLists(before.split(/(\s+)/), after.split(/(\s+)/));
    return [
      { kind: "removed", parts: toParts(words, "removed") },
      { kind: "added", parts: toParts(words, "added") },
    ];
  }

  return diffLists(toLines(before), toLines(after)).map(({ kind, text }) => ({
    kind,
    parts: [{ text, isChanged: false }],
  }));
}

export function countLines(changes: HistoryChange[]) {
  const lines = changes.flatMap(getDiffLines);
  return {
    added: lines.filter(({ kind }) => kind === "added").length,
    removed: lines.filter(({ kind }) => kind === "removed").length,
  };
}
