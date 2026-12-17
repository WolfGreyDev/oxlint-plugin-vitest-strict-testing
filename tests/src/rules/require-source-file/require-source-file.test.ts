import process from "node:process";

import { RuleTester } from "oxlint/plugins-dev";
import { describe } from "vitest";

import { requireSourceFileRule } from "../../../../src/rules/require-source-file/index.js";

describe("require-source-file", () => {
  describe("requireSourceFileRule", () => {
    const tester = new RuleTester({
      cwd: process.cwd(),
      languageOptions: {
        parserOptions: {
          lang: "ts",
        },
      },
    });

    tester.run("require-source-file", requireSourceFileRule, {
      valid: [
        {
          code: "describe('sampleFixture', () => {});",
          filename: "fixtures/sampleFixture.test.ts",
        },
        {
          code: "describe('requireSourceFileRule', () => {});",
          filename: "tests/src/rules/require-source-file/require-source-file.test.ts",
        },
        {
          code: "describe('E2E CLI Suite', () => {});",
          filename: "tests/e2e/cli.test.ts",
          options: [{ e2eDir: "tests/e2e" }],
        },
      ],
      invalid: [
        {
          code: "describe('ghost', () => {});",
          filename: "tests/api/actions/completelyNonExistentFile12345.test.ts",
          errors: [
            {
              messageId: "missingSourceFile",
              data: {
                sourcePath: "api/actions/completelyNonExistentFile12345.ts",
              },
            },
          ],
        },
        {
          code: "describe('orphan', () => {});",
          filename: "custom/isolated/unmatchedOrphan.test.ts",
          errors: [
            {
              messageId: "missingSourceFile",
              data: {
                sourcePath: "custom/isolated/unmatchedOrphan.ts",
              },
            },
          ],
        },
      ],
    });
  });
});
