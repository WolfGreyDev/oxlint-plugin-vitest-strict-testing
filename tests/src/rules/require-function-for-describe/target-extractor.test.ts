import { describe, expect, test } from "vitest";

import {
  collectSourceTargets,
  extractFileTargets,
  stripComments,
} from "../../../../src/rules/require-function-for-describe/target-extractor.js";

import type { TargetExtractOptions } from "../../../../src/rules/require-function-for-describe/target-extractor.js";

const DEFAULT_OPTIONS: TargetExtractOptions = {
  checkExports: true,
  checkInternalFunctions: true,
  checkInternalVariables: true,
  checkReexports: true,
};

describe("target-extractor", () => {
  describe("stripComments", () => {
    test("removes single-line and multi-line comments", () => {
      const code = `
        // single line comment
        export function foo() {}
        /* multi
           line */
        const bar = 1;
      `;
      const stripped = stripComments(code);
      expect(stripped).not.toContain("single line comment");
      expect(stripped).not.toContain("multi");
      expect(stripped).toContain("export function foo");
    });
  });

  describe("collectSourceTargets", () => {
    test("collects exported functions and classes", () => {
      const code =
        "export function computeTotal() {}\nexport class OrderManager {\n  processOrder() {}\n}";
      const targets = collectSourceTargets(code, DEFAULT_OPTIONS);
      expect(targets.has("computeTotal")).toBe(true);
      expect(targets.has("OrderManager")).toBe(true);
      expect(targets.has("processOrder")).toBe(true);
    });

    test("collects internal functions and arrow variables", () => {
      const code =
        "function helperA() {}\nconst helperB = () => {};\nconst helperC = function() {};";
      const targets = collectSourceTargets(code, DEFAULT_OPTIONS);
      expect(targets.has("helperA")).toBe(true);
      expect(targets.has("helperB")).toBe(true);
      expect(targets.has("helperC")).toBe(true);
    });

    test("ignores non-function variables", () => {
      const code = "const MAX_LIMIT = 50;";
      const targets = collectSourceTargets(code, DEFAULT_OPTIONS);
      expect(targets.has("MAX_LIMIT")).toBe(false);
    });

    test("includes re-exported symbols when checkReexports is true", () => {
      const code = 'export * from "./auth.js";';
      const targets = collectSourceTargets(code, {
        ...DEFAULT_OPTIONS,
        checkReexports: true,
      });
      expect(targets.has("auth")).toBe(true);
      expect(targets.has("exports")).toBe(true);
    });

    test("filters out reserved keywords from matched targets", () => {
      const code = "function while() {}\nconst return = () => {};";
      const targets = collectSourceTargets(code, DEFAULT_OPTIONS);
      expect(targets.has("while")).toBe(false);
      expect(targets.has("return")).toBe(false);
    });

    test("skips internal variables when checkInternalVariables is false", () => {
      const code = "const helperB = () => {};\nconst helperC = function() {};";
      const targets = collectSourceTargets(code, {
        ...DEFAULT_OPTIONS,
        checkInternalVariables: false,
      });
      expect(targets.has("helperB")).toBe(false);
      expect(targets.has("helperC")).toBe(false);
    });

    test("defaults checkInternalVariables to true when undefined", () => {
      const code = "const helperB = () => {};";
      const targets = collectSourceTargets(code, {
        checkExports: true,
        checkInternalFunctions: true,
        checkReexports: true,
      });
      expect(targets.has("helperB")).toBe(true);
    });
  });

  describe("extractFileTargets", () => {
    test("returns empty set for non-existent file path", () => {
      const targets = extractFileTargets("/non/existent/path/neverExists9999.ts", DEFAULT_OPTIONS);
      expect(targets.size).toBe(0);
    });

    test("extracts targets from an existing source file", () => {
      const targets = extractFileTargets("fixtures/sampleFixture.ts", DEFAULT_OPTIONS);
      expect(targets.has("run")).toBe(true);
      expect(targets.has("SampleClient")).toBe(true);
    });
  });
});
