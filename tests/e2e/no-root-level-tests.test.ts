import { describe, expect, test } from "vitest";

import {
  CLI_TEST_TIMEOUT,
  EXIT_CODE_FAILURE,
  EXIT_CODE_SUCCESS,
  runOxlintFixturePath,
} from "./helpers/oxlint-runner.js";

describe("E2E no-root-level-tests", () => {
  const ruleName = "vitest-strict-testing/no-root-level-tests";

  test(
    "passes when tests are nested inside unit describe blocks",
    () => {
      const result = runOxlintFixturePath("fixtures/sampleFixture.test.ts", ruleName);
      expect(result.status).toBe(EXIT_CODE_SUCCESS);
    },
    CLI_TEST_TIMEOUT,
  );

  test(
    "fails with exit code 1 when test is declared at root level",
    () => {
      const result = runOxlintFixturePath("fixtures/invalid/no-root-level-tests.test.ts", ruleName);
      expect(result.status).toBe(EXIT_CODE_FAILURE);
      expect(result.stdout).toContain("no-root-level-tests");
      expect(result.stdout).toContain("Tests cannot be placed outside a describe block");
    },
    CLI_TEST_TIMEOUT,
  );
});
