import { describe, expect, test } from "vitest";

import {
  CLI_TEST_TIMEOUT,
  EXIT_CODE_FAILURE,
  EXIT_CODE_SUCCESS,
  runOxlintFixturePath,
} from "./helpers/oxlint-runner.js";

describe("E2E require-source-file", () => {
  const ruleName = "vitest-strict-testing/require-source-file";

  test(
    "passes when test file has a corresponding source file",
    () => {
      const result = runOxlintFixturePath("fixtures/sampleFixture.test.ts", ruleName);
      expect(result.status).toBe(EXIT_CODE_SUCCESS);
    },
    CLI_TEST_TIMEOUT,
  );

  test(
    "fails with exit code 1 when test file is missing corresponding source file",
    () => {
      const result = runOxlintFixturePath(
        "fixtures/invalid/require-source-file/orphan.test.ts",
        ruleName,
      );
      expect(result.status).toBe(EXIT_CODE_FAILURE);
      expect(result.stdout).toContain("require-source-file");
      expect(result.stdout).toContain("Test file has no corresponding source file");
    },
    CLI_TEST_TIMEOUT,
  );
});
