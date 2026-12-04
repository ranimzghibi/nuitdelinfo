import type { SizeMatrix, SizeMatrixRow } from "./types";

const SIZE_TOKEN = "(?:XXS|XS|S|M|L|XL|XXL|XXXL)";
/** "XS - 400 mm", "XS : 10,50 Kg", "XS/S - 165 mm", "M/L/XL : 350 mm", "XS : 154 - 165 cm" */
const SIZE_LINE = new RegExp(`^(${SIZE_TOKEN}(?:\\s*/\\s*${SIZE_TOKEN})*)\\s*[-:]\\s*(.+)$`, "i");

function cleanHeader(line: string, fallback: string): string {
  const h = line.replace(/\s*:\s*$/, "").trim();
  return h && h.length <= 60 ? h : fallback;
}

/**
 * Extracts per-size rows from free text. The row label is the line just above
 * the size lines (e.g. "Longueur de manivelle"), or the section title.
 */
export function parseSizeRows(text: string, title: string, source: string): SizeMatrixRow[] {
  const rows: SizeMatrixRow[] = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  let current: SizeMatrixRow | null = null;
  let header = title;
  for (const line of lines) {
    const m = line.match(SIZE_LINE);
    if (m) {
      if (!current) {
        current = { label: header, source, values: {} };
        rows.push(current);
      }
      for (const size of m[1].split("/").map((s) => s.trim().toUpperCase())) current.values[size] = m[2].trim();
    } else if (line) {
      current = null;
      header = cleanHeader(line, title);
    }
  }
  return rows.filter((r) => Object.keys(r.values).length >= 2);
}

/** Aligns rows on the sizes actually sold and lists sold sizes the data does not cover. */
export function buildSizeMatrix(rows: SizeMatrixRow[], soldSizes: string[]): SizeMatrix | null {
  if (rows.length === 0) return null;
  const sizes = soldSizes.length ? soldSizes : [...new Set(rows.flatMap((r) => Object.keys(r.values)))];
  const aligned = rows.map((r) => ({ ...r, values: Object.fromEntries(sizes.map((s) => [s, r.values[s] ?? null])) }));
  const uncovered = sizes.filter((s) => aligned.every((r) => r.values[s] === null));
  return { sizes, rows: aligned, uncovered };
}
