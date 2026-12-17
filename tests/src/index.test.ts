import { describe, expect, test } from "vitest";

import plugin from "../../src/index.js";
import {
  globalMockCleanupRule,
  noEmptyDescribeRule,
  noInternalViMockRule,
  noRootLevelTestsRule,
  requireDescribePerFunctionRule,
  requireFunctionForDescribeRule,
  requireGellySourceFileRule,
  requireRootDescribeMatchFileRule,
  requireSourceFileRule,
  requireTestFileRule,
} from "../../src/rules/index.js";

describe("index", () => {
  describe("plugin", () => {
    test("defines plugin metadata name as strict-testing-plugin", () => {
      expect(plugin.meta?.name).toBe("vitest-strict-testing");
    });

    test("registers require-source-file rule", () => {
      expect(plugin.rules["require-source-file"]).toBe(requireSourceFileRule);
    });

    test("registers require-gelly-source-file rule", () => {
      expect(plugin.rules["require-gelly-source-file"]).toBe(requireGellySourceFileRule);
    });

    test("registers require-root-describe-match-file rule", () => {
      expect(plugin.rules["require-root-describe-match-file"]).toBe(
        requireRootDescribeMatchFileRule,
      );
    });

    test("registers no-root-level-tests rule", () => {
      expect(plugin.rules["no-root-level-tests"]).toBe(noRootLevelTestsRule);
    });

    test("registers no-empty-describe rule", () => {
      expect(plugin.rules["no-empty-describe"]).toBe(noEmptyDescribeRule);
    });

    test("registers require-describe-per-function rule", () => {
      expect(plugin.rules["require-describe-per-function"]).toBe(requireDescribePerFunctionRule);
    });

    test("registers require-describe-per-export alias", () => {
      expect(plugin.rules["require-describe-per-export"]).toBe(requireDescribePerFunctionRule);
    });

    test("registers require-function-for-describe rule", () => {
      expect(plugin.rules["require-function-for-describe"]).toBe(requireFunctionForDescribeRule);
    });

    test("registers require-export-for-describe alias", () => {
      expect(plugin.rules["require-export-for-describe"]).toBe(requireFunctionForDescribeRule);
    });

    test("registers no-internal-vi-mock rule", () => {
      expect(plugin.rules["no-internal-vi-mock"]).toBe(noInternalViMockRule);
    });

    test("registers global-mock-cleanup rule", () => {
      expect(plugin.rules["global-mock-cleanup"]).toBe(globalMockCleanupRule);
    });

    test("registers require-test-file rule", () => {
      expect(plugin.rules["require-test-file"]).toBe(requireTestFileRule);
    });
  });
});
