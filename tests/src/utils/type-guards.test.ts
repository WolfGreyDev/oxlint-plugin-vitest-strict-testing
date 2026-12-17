import { describe, expect, test } from "vitest";

import { isRecord, parseStringArray } from "../../../src/utils/type-guards.js";

describe("type-guards", () => {
  describe("isRecord", () => {
    test("returns true for objects and arrays", () => {
      expect(isRecord({})).toBe(true);
      expect(isRecord({ key: "value" })).toBe(true);
      expect(isRecord([])).toBe(true);
    });

    test("returns false for null and primitives", () => {
      expect(isRecord(null)).toBe(false);
      expect(isRecord(undefined)).toBe(false);
      expect(isRecord(123)).toBe(false);
      expect(isRecord("string")).toBe(false);
      expect(isRecord(true)).toBe(false);
    });
  });

  describe("parseStringArray", () => {
    test("returns string array when property is valid", () => {
      const record = { items: ["a", "b", "c"] };
      expect(parseStringArray(record, "items")).toStrictEqual(["a", "b", "c"]);
    });

    test("filters out non-string elements", () => {
      const record = { items: ["a", 123, true, null, "b"] };
      expect(parseStringArray(record, "items")).toStrictEqual(["a", "b"]);
    });

    test("returns undefined when property is not an array or record is null", () => {
      expect(parseStringArray(null, "items")).toBeUndefined();
      expect(parseStringArray(undefined, "items")).toBeUndefined();
      expect(parseStringArray({ items: "not-array" }, "items")).toBeUndefined();
      expect(parseStringArray({ other: [1, 2] }, "items")).toBeUndefined();
    });
  });
});
