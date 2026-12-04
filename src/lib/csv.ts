import { createHmac } from "node:crypto";

type Cell = string | number | boolean | null | undefined | Date | string[];

/**
 * RFC 4180 CSV with spreadsheet formula-injection protection: cells starting
 * with = + - @ (or tab/CR) are prefixed with an apostrophe.
 */
export function toCsv(header: string[], rows: Cell[][]): string {
  const cell = (value: Cell): string => {
    if (value === null || value === undefined) return "";
    let s = value instanceof Date ? value.toISOString() : Array.isArray(value) ? value.join("|") : String(value);
    if (/^[=+\-@\t\r]/.test(s) && typeof value === "string") s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

/** Stable, non-reversible participant pseudonym for exports (no names, no emails). */
export function pseudonym(userId: string | null, salt: string): string {
  if (!userId) return "anonymous";
  return createHmac("sha256", salt).update(userId).digest("hex").slice(0, 12);
}
