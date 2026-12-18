import { describe, expect, test } from "vitest";

import {
  DEFAULT_INTERNAL_PREFIXES,
  resolveDescribePerFunctionConfig,
  resolveEffectiveRecord,
  resolveFilterConfig,
  resolveNoInternalViMockConfig,
  resolveSourcePathConfig,
  resolveTestPathConfig,
} from "../../../src/utils/config-resolver.js";

import type { Context } from "@oxlint/plugins";

function createFakeContext(settings: unknown, options: unknown[] = []): Context {
  return {
    filename: "/app/src/example.ts",
    settings: settings as Context["settings"],
    options,
  } as unknown as Context;
}

describe("config-resolver", () => {
  describe("DEFAULT_INTERNAL_PREFIXES", () => {
    test("defines standard base alias prefixes", () => {
      expect(DEFAULT_INTERNAL_PREFIXES).toStrictEqual(["@/", "~/", "#"]);
    });
  });

  describe("resolveEffectiveRecord", () => {
    test("returns rule options when no settings exist", () => {
      const context = createFakeContext(undefined, [{ testDir: "specs" }]);
      const result = resolveEffectiveRecord(context);
      expect(result).toStrictEqual({ testDir: "specs" });
    });

    test("merges global settings with rule options", () => {
      const settings = {
        "vitest-strict-testing": {
          sourceDir: "source",
          testDir: "tests",
        },
      };
      const context = createFakeContext(settings, [{ testDir: "custom-tests" }]);
      const result = resolveEffectiveRecord(context);
      expect(result).toStrictEqual({
        sourceDir: "source",
        testDir: "custom-tests",
      });
    });

    test("supports strict-testing fallback key in settings", () => {
      const settings = {
        "strict-testing": {
          sourceDir: "app",
        },
      };
      const context = createFakeContext(settings);
      const result = resolveEffectiveRecord(context);
      expect(result).toStrictEqual({ sourceDir: "app" });
    });
  });

  describe("resolveFilterConfig", () => {
    test("extracts include and exclude string arrays", () => {
      const settings = {
        "vitest-strict-testing": {
          include: ["src/**/*.ts"],
          exclude: ["**/*.d.ts"],
        },
      };
      const context = createFakeContext(settings);
      const result = resolveFilterConfig(context);
      expect(result).toStrictEqual({
        include: ["src/**/*.ts"],
        exclude: ["**/*.d.ts"],
      });
    });

    test("handles non-array values safely", () => {
      const settings = {
        "vitest-strict-testing": {
          include: 123,
          exclude: null,
        },
      };
      const context = createFakeContext(settings);
      const result = resolveFilterConfig(context);
      expect(result).toStrictEqual({
        include: undefined,
        exclude: undefined,
      });
    });
  });

  describe("resolveTestPathConfig", () => {
    test("extracts testDir, sourceDir, and testSuffix", () => {
      const settings = {
        "vitest-strict-testing": {
          testDir: "tests/src",
          sourceDir: "src",
          testSuffix: ".spec",
        },
      };
      const context = createFakeContext(settings);
      const result = resolveTestPathConfig(context);
      expect(result).toStrictEqual({
        testDir: "tests/src",
        sourceDir: "src",
        testSuffix: ".spec",
        e2eDir: undefined,
        include: undefined,
        exclude: undefined,
      });
    });

    test("allows testDir to be null", () => {
      const settings = {
        "vitest-strict-testing": {
          testDir: null,
        },
      };
      const context = createFakeContext(settings);
      const result = resolveTestPathConfig(context);
      expect(result.testDir).toBeNull();
    });
  });

  describe("resolveSourcePathConfig", () => {
    test("extracts source path settings", () => {
      const settings = {
        "vitest-strict-testing": {
          testDir: "specs",
          sourceDir: "lib",
        },
      };
      const context = createFakeContext(settings);
      const result = resolveSourcePathConfig(context);
      expect(result).toStrictEqual({
        testDir: "specs",
        sourceDir: "lib",
        e2eDir: undefined,
        include: undefined,
        exclude: undefined,
      });
    });

    test("extracts e2eDir when configured", () => {
      const settings = {
        "vitest-strict-testing": {
          e2eDir: "tests/e2e",
        },
      };
      const context = createFakeContext(settings);
      const result = resolveSourcePathConfig(context);
      expect(result.e2eDir).toBe("tests/e2e");
    });

    test("defaults e2eDir to undefined when omitted", () => {
      const context = createFakeContext({});
      const result = resolveSourcePathConfig(context);
      expect(result.e2eDir).toBeUndefined();
    });

    test("preserves null e2eDir when explicitly configured", () => {
      const settings = {
        "vitest-strict-testing": {
          e2eDir: null,
        },
      };
      const context = createFakeContext(settings);
      const result = resolveSourcePathConfig(context);
      expect(result.e2eDir).toBeNull();
    });
  });

  describe("resolveNoInternalViMockConfig", () => {
    test("defaults internalPrefixes using default sourceDir when omitted", () => {
      const context = createFakeContext({});
      const result = resolveNoInternalViMockConfig(context);
      expect(result.internalPrefixes).toStrictEqual(["@/", "~/", "#", "src/"]);
    });

    test("derives source prefix dynamically from configured sourceDir", () => {
      const settings = {
        "vitest-strict-testing": {
          sourceDir: "lib",
        },
      };
      const context = createFakeContext(settings);
      const result = resolveNoInternalViMockConfig(context);
      expect(result.internalPrefixes).toStrictEqual(["@/", "~/", "#", "lib/"]);
    });

    test("handles empty sourceDir setting by omitting source prefix", () => {
      const settings = {
        "vitest-strict-testing": {
          sourceDir: "",
        },
      };
      const context = createFakeContext(settings);
      const result = resolveNoInternalViMockConfig(context);
      expect(result.internalPrefixes).toStrictEqual(["@/", "~/", "#"]);
    });

    test("extracts internalPrefixes and filterOptions from settings", () => {
      const settings = {
        "vitest-strict-testing": {
          internalPrefixes: ["custom-prefix", "alias/"],
          exclude: ["tests/mocks/**"],
        },
      };
      const context = createFakeContext(settings);
      const result = resolveNoInternalViMockConfig(context);
      expect(result.internalPrefixes).toStrictEqual([
        "custom-prefix/",
        "alias/",
        "@/",
        "~/",
        "#",
        "src/",
      ]);
      expect(result.filterOptions.exclude).toStrictEqual(["tests/mocks/**"]);
    });
  });

  describe("resolveDescribePerFunctionConfig", () => {
    test("extracts default configuration when options are omitted", () => {
      const context = createFakeContext({});
      const result = resolveDescribePerFunctionConfig(context);
      expect(result.depth).toBe(1);
      expect(result.targetOptions.checkExports).toBe(true);
      expect(result.targetOptions.checkInternalFunctions).toBe(true);
      expect(result.targetOptions.checkInternalVariables).toBe(true);
      expect(result.targetOptions.checkExportedVariables).toBe(false);
      expect(result.pathOptions.testDir).toBe("tests");
      expect(result.pathOptions.sourceDir).toBe("src");
      expect(result.pathOptions.testSuffix).toBe(".test");
    });

    test("overrides defaults with provided settings and options", () => {
      const settings = {
        "vitest-strict-testing": {
          testDir: "specs",
          sourceDir: "source",
          depth: 0,
        },
      };
      const options = [
        {
          checkExports: false,
          checkExportedVariables: true,
          testSuffix: ".spec",
        },
      ];
      const context = createFakeContext(settings, options);
      const result = resolveDescribePerFunctionConfig(context);
      expect(result.depth).toBe(0);
      expect(result.targetOptions.checkExports).toBe(false);
      expect(result.targetOptions.checkExportedVariables).toBe(true);
      expect(result.pathOptions.testDir).toBe("specs");
      expect(result.pathOptions.sourceDir).toBe("source");
      expect(result.pathOptions.testSuffix).toBe(".spec");
    });
  });
});
