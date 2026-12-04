import { describe, expect, it } from "vitest";
import { pseudonym, toCsv } from "./csv";

describe("toCsv", () => {
  it("quotes separators and doubles quotes", () => {
    expect(toCsv(["a", "b"], [["x,y", 'say "hi"']])).toBe('a,b\r\n"x,y","say ""hi"""\r\n');
  });

  it("neutralises spreadsheet formulas in text cells", () => {
    expect(toCsv(["note"], [["=HYPERLINK(\"http://evil\")"], ["+1"], ["@SUM(A1)"]])).toContain("'=HYPERLINK");
    expect(toCsv(["n"], [[-3]])).toBe("n\r\n-3\r\n"); // real numbers are untouched
  });

  it("joins arrays and serialises dates", () => {
    expect(toCsv(["a", "d"], [[["surf", "swimming"], new Date("2026-12-03T08:00:00Z")]])).toBe("a,d\r\nsurf|swimming,2026-12-03T08:00:00.000Z\r\n");
  });
});

describe("pseudonym", () => {
  it("is stable per user and salt, and reveals nothing", () => {
    const id = "6b7c1f6e-0000-4000-8000-000000000000";
    expect(pseudonym(id, "s")).toBe(pseudonym(id, "s"));
    expect(pseudonym(id, "s")).not.toBe(pseudonym(id, "t"));
    expect(pseudonym(id, "s")).not.toContain("6b7c");
    expect(pseudonym(null, "s")).toBe("anonymous");
  });
});
