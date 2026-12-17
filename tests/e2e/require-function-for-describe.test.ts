import { describe, expect, test } from "vitest";

import {
  CLI_TEST_TIMEOUT,
  EXIT_CODE_FAILURE,
  EXIT_CODE_SUCCESS,
  runOxlintFixturePath,
} from "./helpers/oxlint-runner.js";

describe("E2E require-function-for-describe", () => {
  const ruleName = "vitest-strict-testing/require-function-for-describe";

  test(
    "passes when all describe blocks match declarations in source file",
    () => {
      const result = runOxlintFixturePath("fixtures/sampleFixture.test.ts", ruleName);
      expect(result.status).toBe(EXIT_CODE_SUCCESS);
    },
    CLI_TEST_TIMEOUT,
  );

  test(
    "fails with exit code 1 when describe block has no corresponding source declaration",
    () => {
      const result = runOxlintFixturePath(
        "fixtures/invalid/require-function-for-describe/math.test.ts",
        ruleName,
      );
      expect(result.status).toBe(EXIT_CODE_FAILURE);
      expect(result.stdout).toContain("require-function-for-describe");
      expect(result.stdout).toContain("nonExistentOperation");
    },
    CLI_TEST_TIMEOUT,
  );
});
