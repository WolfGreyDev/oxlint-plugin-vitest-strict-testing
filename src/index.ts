import { eslintCompatPlugin } from "@oxlint/plugins";

import {
  globalMockCleanupRule,
  noEmptyDescribeRule,
  noInternalViMockRule,
  noRootLevelTestsRule,
  requireDescribePerFunctionRule,
  requireFunctionForDescribeRule,
  requireGellySourceFileRule,
  requireRootDescribeMatchFileRule,
  requireSourceFileRule,
  requireTestFileRule,
} from "./rules/index.js";

const plugin = eslintCompatPlugin({
  meta: {
    name: "vitest-strict-testing",
  },
  rules: {
    "require-test-file": requireTestFileRule,
    "require-describe-per-function": requireDescribePerFunctionRule,
    "require-describe-per-export": requireDescribePerFunctionRule,
    "require-source-file": requireSourceFileRule,
    "require-gelly-source-file": requireGellySourceFileRule,
    "require-root-describe-match-file": requireRootDescribeMatchFileRule,
    "no-root-level-tests": noRootLevelTestsRule,
    "no-empty-describe": noEmptyDescribeRule,
    "require-function-for-describe": requireFunctionForDescribeRule,
    "require-export-for-describe": requireFunctionForDescribeRule,
    "no-internal-vi-mock": noInternalViMockRule,
    "global-mock-cleanup": globalMockCleanupRule,
  },
});

export default plugin;
