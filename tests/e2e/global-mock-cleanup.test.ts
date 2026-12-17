import { describe, expect, test } from "vitest";

import {
  CLI_TEST_TIMEOUT,
  EXIT_CODE_FAILURE,
  EXIT_CODE_SUCCESS,
  runOxlintFixturePath,
} from "./helpers/oxlint-runner.js";

describe("E2E global-mock-cleanup", () => {
  const ruleName = "vitest-strict-testing/global-mock-cleanup";

  test(
    "passes when no manual mock cleanup methods are called",
    () => {
      const result = runOxlintFixturePath("fixtures/sampleFixture.test.ts", ruleName);
      expect(result.status).toBe(EXIT_CODE_SUCCESS);
    },
    CLI_TEST_TIMEOUT,
  );

  test(
    "fails with exit code 1 when vi.restoreAllMocks is invoked",
    () => {
      const result = runOxlintFixturePath("fixtures/invalid/global-mock-cleanup.test.ts", ruleName);
      expect(result.status).toBe(EXIT_CODE_FAILURE);
      expect(result.stdout).toContain("global-mock-cleanup");
      expect(result.stdout).toContain("Manual mock cleanup");
    },
    CLI_TEST_TIMEOUT,
  );
});
