import { describe, expect, test } from "vitest";

import { CLI_TEST_TIMEOUT, EXIT_CODE_SUCCESS, runOxlintHost } from "./helpers/oxlint-runner.js";

describe("CLI E2E Exemption Verification", () => {
  test(
    "exempts E2E test files from unit-mapping rules",
    () => {
      const result = runOxlintHost("tests/e2e/cli-exemption.test.ts");
      expect(result.status).toBe(EXIT_CODE_SUCCESS);
      expect(result.stdout).not.toContain("missingSourceFile");
      expect(result.stdout).not.toContain("mismatchedRootDescribe");
    },
    CLI_TEST_TIMEOUT,
  );
});
