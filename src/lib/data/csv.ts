import type { CsvTable } from "@/types/data/data.types";

const DELIMITERS = [",", ";", "\t", "|"];

const MIN_COLUMNS = 3;

function splitCsv(text: string, delimiter: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let isQuoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (isQuoted) {
      if (char === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        isQuoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"' && !cell.trim()) {
      isQuoted = true;
      cell = "";
    } else if (char === delimiter) {
      row.push(cell.trim());
      cell = "";
    } else if (char === "\n") {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }

  row.push(cell.trim());
  rows.push(row);
  return rows.filter((cells) => cells.some(Boolean));
}

export function parseCsv(text: string): CsvTable | null {
  const clean = text.replace(/^﻿/, "");
  const options = DELIMITERS.map((delimiter) => splitCsv(clean, delimiter));
  const count = (rows: string[][]) =>
    rows.filter((cells) => cells.length >= MIN_COLUMNS).length;
  const rows = options.reduce((best, next) =>
    count(next) > count(best) ? next : best,
  );
  const start = rows.findIndex(
    (cells) =>
      cells.filter(Boolean).length >= MIN_COLUMNS &&
      cells.some((cell) => /\bdate\b/i.test(cell)),
  );

  if (start < 0) {
    return null;
  }

  return { header: rows[start], rows: rows.slice(start + 1) };
}

function toCell(value: string | number | null) {
  const text = value === null ? "" : String(value);
  const safe =
    typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(rows: (string | number | null)[][]) {
  return `﻿${rows.map((cells) => cells.map(toCell).join(",")).join("\r\n")}\r\n`;
}
