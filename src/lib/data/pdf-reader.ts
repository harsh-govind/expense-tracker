import type { PdfLine } from "@/types/data/data.types";

const LINE_TOLERANCE = 3;

const GAP = 6;

const BLOCK_SPACING = 1.5;

export class PdfPasswordError extends Error {
  constructor(readonly isWrong: boolean) {
    super("Password needed");
  }
}

interface Piece {
  text: string;
  x: number;
  y: number;
  end: number;
  height: number;
}

function toLines(pieces: Piece[]): PdfLine[] {
  const lines: { y: number; pieces: Piece[] }[] = [];

  for (const piece of pieces.toSorted((a, b) => b.y - a.y || a.x - b.x)) {
    const line = lines.find(({ y }) => Math.abs(y - piece.y) <= LINE_TOLERANCE);

    if (line) {
      line.pieces.push(piece);
    } else {
      lines.push({ y: piece.y, pieces: [piece] });
    }
  }

  return lines.map((line, index) => {
    const above = lines[index - 1];
    const height = Math.max(...line.pieces.map((piece) => piece.height));
    const cells: (PdfLine["cells"][number] & { end: number })[] = [];

    for (const piece of line.pieces.toSorted((a, b) => a.x - b.x)) {
      const last = cells[cells.length - 1];

      if (last && piece.x - last.end < GAP) {
        last.text += piece.x - last.end > 1 ? ` ${piece.text}` : piece.text;
        last.end = piece.end;
      } else {
        cells.push({ text: piece.text, x: piece.end, end: piece.end });
      }
    }

    return {
      startsBlock: !above || above.y - line.y > height * BLOCK_SPACING,
      cells: cells.map(({ text, x }) => ({ text: text.trim(), x })),
    };
  });
}

export async function readPdfLines(
  data: ArrayBuffer,
  password?: string,
): Promise<PdfLine[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerPort ??= new Worker(
    new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url),
    { type: "module" },
  );
  const task = pdfjs.getDocument({
    data: data.slice(0),
    password,
  });

  try {
    const document = await task.promise;
    const lines: PdfLine[] = [];

    for (let number = 1; number <= document.numPages; number += 1) {
      const page = await document.getPage(number);
      const { items } = await page.getTextContent();
      lines.push(
        ...toLines(
          items.flatMap((item) =>
            "str" in item && item.str.trim()
              ? {
                  text: item.str,
                  x: item.transform[4],
                  y: item.transform[5],
                  end: item.transform[4] + item.width,
                  height: item.height || Math.abs(item.transform[3]),
                }
              : [],
          ),
        ),
      );
    }

    return lines;
  } catch (error) {
    if (error instanceof pdfjs.PasswordException) {
      throw new PdfPasswordError(Boolean(password));
    }

    throw error;
  } finally {
    void task.destroy();
  }
}
