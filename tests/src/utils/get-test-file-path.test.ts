import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import { describe, expect, test, vi } from "vitest";

import { getTestFilePath } from "../../../src/utils/get-test-file-path.js";

describe("get-test-file-path", () => {
  describe("getTestFilePath", () => {
    test("resolves test file path for mapped workspace root with absolute path", () => {
      const sourcePath = "/app/src/services/verify.ts";
      const expected = path.resolve("/app", "tests", "services", "verify.test.ts");
      expect(getTestFilePath(sourcePath)).toBe(expected);
    });

    test("resolves test file path for relative path starting with root", () => {
      const sourcePath = "src/services/verify.ts";
      const expected = path.resolve(process.cwd(), "tests", "services", "verify.test.ts");
      expect(getTestFilePath(sourcePath)).toBe(expected);
    });

    test("resolves test path with custom sourceDir and testDir options", () => {
      const sourcePath = "/app/lib/services/verify.ts";
      const expected = path.resolve("/app", "specs", "services", "verify.test.ts");
      expect(getTestFilePath(sourcePath, { sourceDir: "lib", testDir: "specs" })).toBe(expected);
    });

    test("applies custom testSuffix option", () => {
      const sourcePath = "/app/src/services/verify.ts";
      const expected = path.resolve("/app", "tests", "services", "verify.spec.ts");
      expect(getTestFilePath(sourcePath, { testSuffix: ".spec" })).toBe(expected);
    });

    test("resolves feature folder flat candidate when direct does not exist", () => {
      const sourcePath = "/app/src/rules/my-rule/my-rule.ts";
      const expected = path.resolve("/app", "tests", "rules", "my-rule", "my-rule.test.ts");
      expect(getTestFilePath(sourcePath)).toBe(expected);
    });

    test("returns direct test file path when it exists on disk", () => {
      const sourcePath = "src/index.ts";
      const expected = path.resolve(process.cwd(), "tests", "src", "index.test.ts");
      expect(
        getTestFilePath(sourcePath, {
          testDir: "tests/src",
          sourceDir: "src",
        }),
      ).toBe(expected);
    });

    test("resolves parent flat candidate when direct does not exist but parent flat test file exists", () => {
      const sourcePath = "src/modules/feature/nested/component.ts";
      const expected = path.resolve(
        process.cwd(),
        "tests",
        "src",
        "modules",
        "feature",
        "component.test.ts",
      );
      const existsSpy = vi.spyOn(fs, "existsSync").mockImplementation((checkPath) => {
        return checkPath === expected;
      });
      try {
        expect(
          getTestFilePath(sourcePath, {
            testDir: "tests/src",
            sourceDir: "src",
          }),
        ).toBe(expected);
      } finally {
        existsSpy.mockRestore();
      }
    });

    test("preserves JSX/TSX and other extensions", () => {
      const sourcePath = "/app/src/components/Button.tsx";
      const expected = path.resolve("/app", "tests", "components", "Button.test.tsx");
      expect(getTestFilePath(sourcePath)).toBe(expected);
    });

    test("normalizes Windows backslashes in source path", () => {
      const sourcePath = String.raw`src\utils\format.ts`;
      const expected = path.resolve(process.cwd(), "tests", "utils", "format.test.ts");
      expect(getTestFilePath(sourcePath)).toBe(expected);
    });

    test("falls back to co-located test path for unmapped root", () => {
      const unmappedSource = "/app/other/helper.ts";
      const expected = path.join("/app/other", "helper.test.ts");
      expect(getTestFilePath(unmappedSource)).toBe(expected);
    });

    test("falls back to co-located test path when testDir is null", () => {
      const unmappedSource = "/app/src/services/verify.ts";
      const expected = "/app/src/services/verify.test.ts";
      expect(getTestFilePath(unmappedSource, { testDir: null })).toBe(expected);
    });

    test("correctly handles parent paths ending with sourceDir without substring collision", () => {
      const sourcePath = "/work/app-src/src/services/api.ts";
      const expected = path.resolve("/work/app-src", "tests", "services", "api.test.ts");
      expect(getTestFilePath(sourcePath, { sourceDir: "src", testDir: "tests" })).toBe(expected);
    });

    test("applies custom testSuffix to co-located test path when testDir is null", () => {
      const unmappedSource = "/app/src/services/verify.ts";
      const expected = "/app/src/services/verify.spec.ts";
      expect(getTestFilePath(unmappedSource, { testDir: null, testSuffix: ".spec" })).toBe(
        expected,
      );
    });
  });
});
