import { describe, expect, test } from "vitest";

import {
  CLI_TEST_TIMEOUT,
  EXIT_CODE_FAILURE,
  EXIT_CODE_SUCCESS,
  runOxlintFixturePath,
} from "./helpers/oxlint-runner.js";

describe("E2E require-describe-per-function", () => {
  const ruleName = "vitest-strict-testing/require-describe-per-function";

  test(
    "passes when all exported functions have corresponding describe blocks",
    () => {
      const result = runOxlintFixturePath("fixtures/sampleFixture.ts", ruleName);
      expect(result.status).toBe(EXIT_CODE_SUCCESS);
    },
    CLI_TEST_TIMEOUT,
  );

  test(
    "fails with exit code 1 when an exported function lacks a describe block",
    () => {
      const result = runOxlintFixturePath(
        "fixtures/invalid/require-describe-per-function/math.ts",
        ruleName,
      );
      expect(result.status).toBe(EXIT_CODE_FAILURE);
      expect(result.stdout).toContain("require-describe-per-function");
      expect(result.stdout).toContain("subtract");
    },
    CLI_TEST_TIMEOUT,
  );
});
