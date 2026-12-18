import { describe, expect, test } from "vitest";

import {
  isE2EFilePath,
  isInternalModule,
  isRelativeImport,
  isTestFile,
  parseFilterOptions,
  shouldProcessFile,
} from "../../../src/utils/file-matcher.js";

describe("file-matcher", () => {
  describe("shouldProcessFile", () => {
    test("returns true when options are not provided", () => {
      expect(shouldProcessFile("src/example.ts")).toBe(true);
      expect(shouldProcessFile("src/example.ts", null)).toBe(true);
    });

    test("matches globstar patterns like src/**/*.ts", () => {
      const options = { include: ["src/**/*.ts"] };
      expect(shouldProcessFile("src/index.ts", options)).toBe(true);
      expect(shouldProcessFile("src/utils/file-matcher.ts", options)).toBe(true);
      expect(shouldProcessFile("src/rules/no-empty-describe/index.ts", options)).toBe(true);
      expect(shouldProcessFile("tests/src/index.test.ts", options)).toBe(false);
    });

    test("matches root-level files against wildcard globstar pattern", () => {
      expect(shouldProcessFile("button.ts", { include: ["**/*.ts"] })).toBe(true);
    });

    test("handles absolute file paths correctly", () => {
      const options = { include: ["src/**/*.ts"] };
      const absolutePath = `${process.cwd()}/src/utils/file-matcher.ts`;
      expect(shouldProcessFile(absolutePath, options)).toBe(true);
    });

    test("excludes files matching exclude patterns", () => {
      const options = {
        include: ["src/**/*.ts"],
        exclude: ["src/**/*.d.ts", "src/**/index.ts"],
      };
      expect(shouldProcessFile("src/utils/file-matcher.ts", options)).toBe(true);
      expect(shouldProcessFile("src/index.ts", options)).toBe(false);
      expect(shouldProcessFile("src/types.d.ts", options)).toBe(false);
    });

    test("normalizes Windows backslashes in paths", () => {
      const options = { include: ["src/**/*.ts"] };
      const windowsPath = String.raw`src\utils\file-matcher.ts`;
      expect(shouldProcessFile(windowsPath, options)).toBe(true);
    });
  });

  describe("isTestFile", () => {
    test("identifies various test file extensions", () => {
      expect(isTestFile("button.test.ts")).toBe(true);
      expect(isTestFile("modal.spec.tsx")).toBe(true);
      expect(isTestFile("parser.test.js")).toBe(true);
      expect(isTestFile("utils.spec.mjs")).toBe(true);
      expect(isTestFile("helper.test.mts")).toBe(true);
      expect(isTestFile("component.spec.jsx")).toBe(true);
      expect(isTestFile("button.test.cjs")).toBe(true);
      expect(isTestFile("helper.spec.cts")).toBe(true);
    });

    test("rejects non-test files", () => {
      expect(isTestFile("button.ts")).toBe(false);
      expect(isTestFile("test-utils.ts")).toBe(false);
      expect(isTestFile("specHelper.ts")).toBe(false);
      expect(isTestFile("index.js")).toBe(false);
    });
  });

  describe("parseFilterOptions", () => {
    test("returns null for non-record inputs", () => {
      expect(parseFilterOptions(null)).toBeNull();
      expect(parseFilterOptions(undefined)).toBeNull();
      expect(parseFilterOptions("invalid")).toBeNull();
      expect(parseFilterOptions(123)).toBeNull();
    });

    test("parses include and exclude arrays from records", () => {
      const input = {
        include: ["src/**/*.ts"],
        exclude: ["**/*.d.ts"],
      };
      expect(parseFilterOptions(input)).toStrictEqual({
        include: ["src/**/*.ts"],
        exclude: ["**/*.d.ts"],
      });
    });

    test("ignores non-string array entries safely", () => {
      const input = {
        include: ["src/**/*.ts", 123, null],
        exclude: [true, "dist/**"],
      };
      expect(parseFilterOptions(input)).toStrictEqual({
        include: ["src/**/*.ts"],
        exclude: ["dist/**"],
      });
    });

    test("handles non-array include and exclude properties safely", () => {
      expect(parseFilterOptions({ include: "invalid", exclude: 123 })).toStrictEqual({
        include: undefined,
        exclude: undefined,
      });
    });
  });

  describe("isE2EFilePath", () => {
    test("returns false when e2eDir is undefined or null", () => {
      expect(isE2EFilePath("tests/e2e/cli.test.ts", undefined)).toBe(false);
      expect(isE2EFilePath("tests/e2e/cli.test.ts", null)).toBe(false);
    });

    test("returns true when file is directly inside e2eDir", () => {
      expect(isE2EFilePath("tests/e2e/cli.test.ts", "tests/e2e")).toBe(true);
    });

    test("returns true when file is in nested subdirectory of e2eDir", () => {
      expect(isE2EFilePath("tests/e2e/sub/cli.test.ts", "tests/e2e")).toBe(true);
    });

    test("returns false for standard unit test file", () => {
      expect(isE2EFilePath("tests/src/utils/ast-guards.test.ts", "tests/e2e")).toBe(false);
    });
  });

  describe("isRelativeImport", () => {
    test("returns true for bare dot and double dot specifiers", () => {
      expect(isRelativeImport(".")).toBe(true);
      expect(isRelativeImport("..")).toBe(true);
    });

    test("returns true for POSIX relative paths", () => {
      expect(isRelativeImport("./service")).toBe(true);
      expect(isRelativeImport("../utils/logger")).toBe(true);
    });

    test("returns true for Windows relative paths", () => {
      expect(isRelativeImport(String.raw`.\service`)).toBe(true);
      expect(isRelativeImport(String.raw`..\utils\logger`)).toBe(true);
    });

    test("returns false for non-relative module specifiers", () => {
      expect(isRelativeImport("axios")).toBe(false);
      expect(isRelativeImport("@/components/Modal")).toBe(false);
      expect(isRelativeImport("src/services/logger")).toBe(false);
      expect(isRelativeImport("node:fs")).toBe(false);
    });
  });

  describe("isInternalModule", () => {
    const prefixes = ["@/", "~/", "#", "src/"];

    test("returns true for any relative import", () => {
      expect(isInternalModule("./local", prefixes)).toBe(true);
      expect(isInternalModule("../parent", prefixes)).toBe(true);
      expect(isInternalModule(".", prefixes)).toBe(true);
      expect(isInternalModule(String.raw`.\win`, prefixes)).toBe(true);
    });

    test("returns true when path starts with configured internal prefix", () => {
      expect(isInternalModule("@/components/Button", prefixes)).toBe(true);
      expect(isInternalModule("~/services/api", prefixes)).toBe(true);
      expect(isInternalModule("#shared/constants", prefixes)).toBe(true);
      expect(isInternalModule("src/utils/format", prefixes)).toBe(true);
    });

    test("returns true for custom prefixes", () => {
      const customPrefixes = ["custom-prefix/", "alias/"];
      expect(isInternalModule("custom-prefix/module", customPrefixes)).toBe(true);
      expect(isInternalModule("alias/service", customPrefixes)).toBe(true);
    });

    test("returns false for external third-party or built-in packages", () => {
      expect(isInternalModule("axios", prefixes)).toBe(false);
      expect(isInternalModule("react", prefixes)).toBe(false);
      expect(isInternalModule("node:fs", prefixes)).toBe(false);
      expect(isInternalModule("@aws-sdk/client-s3", prefixes)).toBe(false);
    });
  });
});
