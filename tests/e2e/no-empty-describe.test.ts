import { describe, expect, test } from "vitest";

import {
  CLI_TEST_TIMEOUT,
  EXIT_CODE_FAILURE,
  EXIT_CODE_SUCCESS,
  runOxlintFixturePath,
} from "./helpers/oxlint-runner.js";

describe("E2E no-empty-describe", () => {
  const ruleName = "vitest-strict-testing/no-empty-describe";

  test(
    "passes when describe block contains test executions",
    () => {
      const result = runOxlintFixturePath("fixtures/sampleFixture.test.ts", ruleName);
      expect(result.status).toBe(EXIT_CODE_SUCCESS);
    },
    CLI_TEST_TIMEOUT,
  );

  test(
    "fails with exit code 1 when describe block has no tests",
    () => {
      const result = runOxlintFixturePath("fixtures/invalid/no-empty-describe.test.ts", ruleName);
      expect(result.status).toBe(EXIT_CODE_FAILURE);
      expect(result.stdout).toContain("no-empty-describe");
      expect(result.stdout).toContain("contains no tests");
    },
    CLI_TEST_TIMEOUT,
  );
});
