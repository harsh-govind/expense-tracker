import { parseStatementDate } from "@/lib/data/statement";
import type { CsvTable, PdfLine } from "@/types/data/data.types";

const MONEY =
  /^(?:₹|rs\.?|inr)?\s*([+-−(]?\s*[\d,]*\d\.\d{2}\)?)\s*(cr|dr|c|d)?\.?$/i;

const DATE_START =
  /^(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{1,2}[-/ ][a-z]{3,9}[-/, ]+\d{2,4}|\d{4}-\d{2}-\d{2})\b/i;

const DATE_ONLY =
  /^(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{1,2}[-/ ][a-z]{3,9}[-/, ]+\d{2,4})$/i;

const OPENING = /opening balance|balance b\/?f|brought forward/i;

const STOP =
  /^(page\b|closing balance|total\b|statement summary|opening balance|\*|this is a computer)/i;

const MAX_TITLE_LINES = 4;

interface Money {
  value: number;
  sign: "in" | "out" | null;
  x: number;
}

interface Row {
  date: string;
  title: string[];
  amount: Money;
  balance: Money | null;
}

function toMoney(text: string, x: number): Money | null {
  const match = MONEY.exec(text.trim());

  if (!match) {
    return null;
  }

  const value = Math.round(Number(match[1].replace(/[^\d.]/g, "")) * 100);
  const suffix = match[2]?.toLowerCase()[0];
  return {
    x,
    value: /[-−(]/.test(match[1]) ? -value : value,
    sign: suffix === "c" ? "in" : suffix === "d" ? "out" : null,
  };
}

function mergeSuffixes(line: PdfLine) {
  const cells: PdfLine["cells"] = [];

  for (const cell of line.cells) {
    const last = cells[cells.length - 1];

    if (last && /^(cr|dr|c|d)\.?$/i.test(cell.text) && toMoney(last.text, 0)) {
      last.text += ` ${cell.text}`;
    } else {
      cells.push({ ...cell });
    }
  }

  return cells;
}

function readLine(line: PdfLine) {
  const cells = mergeSuffixes(line);
  const text = cells
    .map((cell) => cell.text)
    .join(" ")
    .trim();
  const moneys = cells.flatMap((cell) => toMoney(cell.text, cell.x) ?? []);
  const date = DATE_START.exec(text);
  const key = date ? parseStatementDate(date[1]) : null;
  const words = cells
    .filter(
      (cell, index) =>
        !toMoney(cell.text, cell.x) &&
        (index === 0 || !DATE_ONLY.test(cell.text)),
    )
    .map((cell) => cell.text)
    .join(" ")
    .slice(key && date ? date[0].length : 0)
    .trim();

  return {
    text,
    moneys,
    key: moneys.some(({ value }) => value !== 0) ? key : null,
    words,
    isOpening: OPENING.test(text) && moneys.length > 0,
    isNote: !key && !moneys.length && text !== "" && !STOP.test(text),
  };
}

function toBlocks(lines: PdfLine[]) {
  const blocks: ReturnType<typeof readLine>[][] = [];

  for (const line of lines) {
    if (line.startsBlock || !blocks.length) {
      blocks.push([]);
    }

    blocks[blocks.length - 1].push(readLine(line));
  }

  return blocks;
}

function readRows(lines: PdfLine[]) {
  const rows: Row[] = [];
  let opening: number | null = null;
  let isOpen = false;

  for (const block of toBlocks(lines)) {
    const isSingle = block.filter(({ key }) => key).length === 1;
    let before: string[] = [];

    for (const { text, moneys, key, words, isOpening, isNote } of block) {
      if (isOpening) {
        const last = moneys[moneys.length - 1];
        opening = last.sign === "out" ? -last.value : last.value;
        isOpen = false;
      } else if (key) {
        rows.push({
          date: key,
          title: [...before, words].filter(Boolean),
          amount: moneys.find(({ value }) => value !== 0)!,
          balance: moneys.length > 1 ? moneys[moneys.length - 1] : null,
        });
        before = [];
        isOpen = true;
      } else if (isNote && isSingle && !isOpen) {
        before.push(text);
      } else if (
        isNote &&
        isOpen &&
        rows[rows.length - 1].title.length < MAX_TITLE_LINES
      ) {
        rows[rows.length - 1].title.push(text);
      } else {
        isOpen = false;
      }
    }

    if (isSingle) {
      isOpen = false;
    }
  }

  return { rows, opening };
}

function toBalance({ value, sign }: Money) {
  return sign === "out" ? -Math.abs(value) : value;
}

function findDirections(rows: Row[], opening: number | null) {
  const directions: ("in" | "out" | null)[] = rows.map(() => null);
  let previous = opening;

  rows.forEach((row, index) => {
    const balance = row.balance ? toBalance(row.balance) : null;
    const amount = Math.abs(row.amount.value);

    if (balance !== null && previous !== null) {
      if (previous + amount === balance) {
        directions[index] = "in";
      } else if (previous - amount === balance) {
        directions[index] = "out";
      }
    }

    previous = balance;
  });

  for (let index = rows.length - 2; index >= 0; index -= 1) {
    const next = rows[index + 1];
    const row = rows[index];

    if (directions[index] || !row.balance || !next.balance) {
      continue;
    }

    const before = toBalance(next.balance);
    const amount = Math.abs(row.amount.value);

    if (before + amount === toBalance(row.balance)) {
      directions[index] = "in";
    } else if (before - amount === toBalance(row.balance)) {
      directions[index] = "out";
    }
  }

  const known = (direction: "in" | "out") =>
    rows
      .filter((_, index) => directions[index] === direction)
      .map(({ amount }) => amount.x);
  const average = (values: number[]) =>
    values.reduce((total, value) => total + value, 0) / values.length;
  const ins = known("in");
  const outs = known("out");

  return rows.map(({ amount }, index) => {
    if (directions[index] || amount.sign || amount.value < 0) {
      return directions[index] ?? amount.sign ?? "out";
    }

    return ins.length &&
      outs.length &&
      Math.abs(amount.x - average(ins)) < Math.abs(amount.x - average(outs))
      ? "in"
      : "out";
  });
}

export function readPdfStatement(lines: PdfLine[]): CsvTable | null {
  const { rows, opening } = readRows(lines);

  if (!rows.length) {
    return null;
  }

  const directions = findDirections(rows, opening);

  return {
    header: ["Date", "Description", "Money out", "Money in"],
    rows: rows.map(({ date, title, amount }, index) => {
      const value = (Math.abs(amount.value) / 100).toFixed(2);
      const isIn = directions[index] === "in";
      return [date, title.join(" "), isIn ? "" : value, isIn ? value : ""];
    }),
  };
}
