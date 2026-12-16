import { describe, expect, test } from "vitest";

import {
  collectReexports,
  RESERVED_KEYWORDS,
} from "../../../../src/rules/require-function-for-describe/reexport-scanner.js";

describe("reexport-scanner", () => {
  describe("RESERVED_KEYWORDS", () => {
    test("contains JavaScript reserved statement keywords", () => {
      expect(RESERVED_KEYWORDS.has("if")).toBe(true);
      expect(RESERVED_KEYWORDS.has("while")).toBe(true);
      expect(RESERVED_KEYWORDS.has("return")).toBe(true);
    });
  });

  describe("collectReexports", () => {
    test("collects wildcard re-export module name", () => {
      const code = 'export * from "./helpers.js";';
      const targets = new Set<string>();

      collectReexports(code, targets);
      expect(targets.has("helpers")).toBe(true);
      expect(targets.has("exports")).toBe(true);
    });

    test("collects wildcard re-export alias when specified", () => {
      const code = 'export * as myModule from "./helpers.js";';
      const targets = new Set<string>();

      collectReexports(code, targets);
      expect(targets.has("myModule")).toBe(true);
      expect(targets.has("exports")).toBe(true);
    });

    test("resolves penultimate directory segment for index re-exports", () => {
      const code = 'export * from "./auth/index.js";';
      const targets = new Set<string>();

      collectReexports(code, targets);
      expect(targets.has("auth")).toBe(true);
    });

    test("collects named re-exports including aliases", () => {
      const code = 'export { foo, bar as customBar } from "./module.js";';
      const targets = new Set<string>();

      collectReexports(code, targets);
      expect(targets.has("foo")).toBe(true);
      expect(targets.has("customBar")).toBe(true);
      expect(targets.has("exports")).toBe(true);
    });

    test("ignores reserved keywords in re-exports", () => {
      const code = 'export { default as return } from "./module.js";';
      const targets = new Set<string>();

      collectReexports(code, targets);
      expect(targets.has("return")).toBe(false);
    });

    test("does not add exports keyword when no re-exports are present", () => {
      const code = "export function doSomething() {}";
      const targets = new Set<string>();

      collectReexports(code, targets);
      expect(targets.has("exports")).toBe(false);
    });
  });
});
