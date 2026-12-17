import process from "node:process";

import { RuleTester } from "oxlint/plugins-dev";
import { describe } from "vitest";

import { requireTestFileRule } from "../../../../src/rules/require-test-file/index.js";

describe("require-test-file", () => {
  describe("requireTestFileRule", () => {
    const tester = new RuleTester({
      cwd: process.cwd(),
      languageOptions: {
        parserOptions: {
          lang: "ts",
        },
      },
    });

    tester.run("require-test-file", requireTestFileRule, {
      valid: [
        {
          code: "export const sampleFixture = () => {};",
          filename: "fixtures/sampleFixture.ts",
        },
        {
          code: "export const jsModule = () => {};",
          filename: "src/script.js",
        },
        {
          code: "export const testModule = () => {};",
          filename: "tests/src/example.test.ts",
        },
        {
          code: "export const excludedModule = () => {};",
          filename: "src/ignored.ts",
          options: [{ exclude: ["src/ignored.ts"] }],
        },
      ],
      invalid: [
        {
          code: "export const orphan = () => {};",
          filename: "src/services/totallyOrphanFile12345.ts",
          errors: [
            {
              messageId: "missingTestFile",
              data: {
                testPath: "tests/services/totallyOrphanFile12345.test.ts",
              },
            },
          ],
        },
        {
          code: "export const orphan = () => {};",
          filename: "custom/isolated/unmatchedOrphan.ts",
          errors: [
            {
              messageId: "missingTestFile",
              data: {
                testPath: "custom/isolated/unmatchedOrphan.test.ts",
              },
            },
          ],
        },
      ],
    });
  });
});
