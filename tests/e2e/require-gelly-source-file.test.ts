import { describe, expect, test } from "vitest";

import {
  CLI_TEST_TIMEOUT,
  EXIT_CODE_FAILURE,
  EXIT_CODE_SUCCESS,
  runOxlintFixturePath,
} from "./helpers/oxlint-runner.js";

describe("E2E require-gelly-source-file", () => {
  const ruleName = "vitest-strict-testing/require-gelly-source-file";

  test(
    "passes when test file has a corresponding gelly source file",
    () => {
      const result = runOxlintFixturePath("fixtures/sampleFilter.test.ts", ruleName);
      expect(result.status).toBe(EXIT_CODE_SUCCESS);
    },
    CLI_TEST_TIMEOUT,
  );

  test(
    "fails with exit code 1 when test file lacks a corresponding gelly source file",
    () => {
      const result = runOxlintFixturePath(
        "fixtures/invalid/require-gelly-source-file.test.ts",
        ruleName,
      );
      expect(result.status).toBe(EXIT_CODE_FAILURE);
      expect(result.stdout).toContain("require-gelly-source-file");
      expect(result.stdout).toContain("no corresponding Gelly source file");
    },
    CLI_TEST_TIMEOUT,
  );
});
