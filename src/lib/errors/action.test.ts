import { describe, expect, it } from "vitest";
import { z } from "zod";
import { formDataToObject, parseInput, toActionFailure } from "./action";
import { AppError, ForbiddenError } from "./index";

describe("formDataToObject", () => {
  it("keeps single values, groups repeated keys and drops empty strings", () => {
    const fd = new FormData();
    fd.append("title", "Clean Our Beach");
    fd.append("tags[]", "plastic");
    fd.append("activity", "surf");
    fd.append("activity", "swimming");
    fd.append("note", "");
    expect(formDataToObject(fd)).toEqual({
      title: "Clean Our Beach",
      tags: ["plastic"],
      activity: ["surf", "swimming"],
    });
  });
});

describe("parseInput", () => {
  const schema = z.object({ name: z.string().min(2), max: z.coerce.number().int().positive() });

  it("returns typed data for valid input", () => {
    expect(parseInput(schema, { name: "Lina", max: "20" })).toEqual({ name: "Lina", max: 20 });
  });

  it("throws a VALIDATION AppError with field errors", () => {
    try {
      parseInput(schema, { name: "L", max: "-1" });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      const appError = error as AppError;
      expect(appError.code).toBe("VALIDATION");
      expect(Object.keys(appError.fieldErrors ?? {})).toEqual(["name", "max"]);
    }
  });
});

describe("toActionFailure", () => {
  it("exposes AppError messages", () => {
    expect(toActionFailure(new ForbiddenError(), "test")).toMatchObject({
      ok: false,
      code: "FORBIDDEN",
      error: "You are not allowed to do that.",
    });
  });

  it("hides unexpected error details", () => {
    const result = toActionFailure(new Error("db password leaked in stack"), "test");
    expect(result).toMatchObject({ ok: false, code: "INTERNAL" });
    expect(result.error).not.toContain("password");
  });
});
