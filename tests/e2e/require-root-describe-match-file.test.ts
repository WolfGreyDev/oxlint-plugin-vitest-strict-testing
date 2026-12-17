import { describe, expect, test } from "vitest";

import {
  CLI_TEST_TIMEOUT,
  EXIT_CODE_FAILURE,
  EXIT_CODE_SUCCESS,
  runOxlintFixturePath,
} from "./helpers/oxlint-runner.js";

describe("E2E require-root-describe-match-file", () => {
  const ruleName = "vitest-strict-testing/require-root-describe-match-file";

  test(
    "passes when root describe name matches the test file name",
    () => {
      const result = runOxlintFixturePath("fixtures/sampleFixture.test.ts", ruleName);
      expect(result.status).toBe(EXIT_CODE_SUCCESS);
    },
    CLI_TEST_TIMEOUT,
  );

  test(
    "fails with exit code 1 when root describe name does not match file name",
    () => {
      const result = runOxlintFixturePath(
        "fixtures/invalid/require-root-describe-match-file/user.test.ts",
        ruleName,
      );
      expect(result.status).toBe(EXIT_CODE_FAILURE);
      expect(result.stdout).toContain("require-root-describe-match-file");
      expect(result.stdout).toContain("Root describe block must match");
    },
    CLI_TEST_TIMEOUT,
  );
});
