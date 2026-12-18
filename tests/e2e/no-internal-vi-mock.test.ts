import { describe, expect, test } from "vitest";

import {
  CLI_TEST_TIMEOUT,
  EXIT_CODE_FAILURE,
  EXIT_CODE_SUCCESS,
  runOxlintFixturePath,
} from "./helpers/oxlint-runner.js";

describe("E2E no-internal-vi-mock", () => {
  const ruleName = "vitest-strict-testing/no-internal-vi-mock";

  test(
    "passes when no internal modules are mocked with vi.mock",
    () => {
      const result = runOxlintFixturePath("fixtures/sampleFixture.test.ts", ruleName);
      expect(result.status).toBe(EXIT_CODE_SUCCESS);
    },
    CLI_TEST_TIMEOUT,
  );

  test(
    "fails with exit code 1 when mocking internal module path",
    () => {
      const expectedViolationCount = 10;
      const result = runOxlintFixturePath(
        "fixtures/invalid/no-internal-vi-mock/sample.test.ts",
        ruleName,
      );
      expect(result.status).toBe(EXIT_CODE_FAILURE);
      expect(result.stdout).toContain("no-internal-vi-mock");
      const matchedViolations =
        result.stdout.match(
          /Internal modules cannot be mocked with vi\.(?:mock|doMock|importMock)\(\)/g,
        ) ?? [];
      expect(matchedViolations).toHaveLength(expectedViolationCount);
      const matchedRecommendations =
        result.stdout.match(/Use namespace imports with vi\.spyOn\(Module, 'method'\) instead/g) ??
        [];
      expect(matchedRecommendations).toHaveLength(expectedViolationCount);
    },
    CLI_TEST_TIMEOUT,
  );
});
