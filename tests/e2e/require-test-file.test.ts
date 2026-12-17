import { describe, expect, test } from "vitest";

import {
  CLI_TEST_TIMEOUT,
  EXIT_CODE_FAILURE,
  EXIT_CODE_SUCCESS,
  runOxlintFixturePath,
} from "./helpers/oxlint-runner.js";

describe("E2E require-test-file", () => {
  const ruleName = "vitest-strict-testing/require-test-file";

  test(
    "passes when source file has a corresponding test file",
    () => {
      const result = runOxlintFixturePath("fixtures/sampleFixture.ts", ruleName);
      expect(result.status).toBe(EXIT_CODE_SUCCESS);
    },
    CLI_TEST_TIMEOUT,
  );

  test(
    "fails with exit code 1 when source file lacks a corresponding test file",
    () => {
      const result = runOxlintFixturePath("fixtures/invalid/require-test-file/orphan.ts", ruleName);
      expect(result.status).toBe(EXIT_CODE_FAILURE);
      expect(result.stdout).toContain("require-test-file");
      expect(result.stdout).toContain("Source file has no corresponding test file");
    },
    CLI_TEST_TIMEOUT,
  );
});
