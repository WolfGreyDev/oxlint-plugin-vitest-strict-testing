import process from "node:process";

import { RuleTester } from "oxlint/plugins-dev";
import { describe, expect, test } from "vitest";

import { requireDescribePerFunctionRule } from "../../../../src/rules/require-describe-per-function/index.js";

import type { Context } from "@oxlint/plugins";

describe("require-describe-per-function", () => {
  describe("requireDescribePerFunctionRule", () => {
    const tester = new RuleTester({
      cwd: process.cwd(),
      languageOptions: {
        parserOptions: {
          lang: "ts",
        },
      },
    });

    const sourceFile = "fixtures/sampleFixture.ts";
    const testFile = "fixtures/sampleFixture.test.ts";

    tester.run("require-describe-per-function", requireDescribePerFunctionRule, {
      valid: [
        {
          code: "export const run = () => {};",
          filename: "api/actions/cascadeSoftDelete.ts",
        },
        {
          code: "type MyType = string; interface MyInterface { id: string; }",
          filename: "api/actions/cascadeSoftDelete.ts",
        },
        {
          code: "export const orphan = () => {};",
          filename: "api/actions/nonExistentSourceFile12345.ts",
        },
        {
          code: "export const run = () => {};",
          filename: "tests/api/actions/cascadeSoftDelete.test.ts",
        },
        {
          code: "export const run = () => {};",
          filename: "api/actions/cascadeSoftDelete.js",
        },
        {
          code: "export const run = () => {};",
          filename: "api/actions/cascadeSoftDelete.spec.ts",
        },
        {
          code: "export const Main = () => {};",
          filename: "tests/web/components/campaign/show/Main.test.tsx",
        },
        {
          code: "const helper = () => {};",
          filename: "api/actions/cascadeSoftDelete.ts",
          options: [{ checkInternalVariables: false }],
        },
        {
          code: "function helper() {}",
          filename: "api/actions/cascadeSoftDelete.ts",
          options: [{ checkInternalFunctions: false }],
        },
        {
          code: "class HelperClass {}",
          filename: "api/actions/cascadeSoftDelete.ts",
          options: [{ checkInternalFunctions: false }],
        },
        {
          code: "export function helper() {}",
          filename: "api/actions/cascadeSoftDelete.ts",
          options: [{ checkExports: false }],
        },
        {
          code: "export const helper = () => {};",
          filename: "api/actions/cascadeSoftDelete.ts",
          options: [{ checkExports: false }],
        },
        {
          code: "export const helper = 1;",
          filename: "api/actions/cascadeSoftDelete.ts",
          options: [{ checkExportedVariables: false }],
        },
        {
          code: "export const helper = 1;",
          filename: "api/actions/cascadeSoftDelete.ts",
        },
        {
          code: "const run = () => {}; export { run };",
          filename: "api/actions/cascadeSoftDelete.ts",
          options: [{ checkInternalVariables: false }],
        },
        {
          code: "export const { a, b } = { a: 1, b: 2 };",
          filename: "api/actions/cascadeSoftDelete.ts",
        },
        {
          code: "export interface MyInterface { a: string; } export type MyType = number;",
          filename: "api/actions/cascadeSoftDelete.ts",
        },
        {
          code: "export function unmockedFn() {}",
          filename: sourceFile,
          settings: {
            "vitest-strict-testing": {
              exclude: [sourceFile],
            },
          },
        },
        {
          code: "let uninitializedVar;",
          filename: "api/actions/cascadeSoftDelete.ts",
        },
        {
          code: "const num = 123;",
          filename: "api/actions/cascadeSoftDelete.ts",
        },
      ],
      invalid: [
        {
          code: "export function missingFunc() {}",
          filename: sourceFile,
          errors: [
            {
              messageId: "missingExportDescribe",
              data: {
                name: "missingFunc",
                testFile,
                kind: "function",
                helpText: `Add 'describe("missingFunc", () => { ... })' inside root 'describe("sampleFixture", () => { ... })' in '${testFile}'`,
              },
            },
          ],
        },
        {
          code: "export class MissingClass {}",
          filename: sourceFile,
          errors: [
            {
              messageId: "missingExportDescribe",
              data: {
                name: "MissingClass",
                testFile,
                kind: "class",
                helpText: `Add 'describe("MissingClass", () => { ... })' inside root 'describe("sampleFixture", () => { ... })' in '${testFile}'`,
              },
            },
          ],
        },
        {
          code: "export const missingVar = 1;",
          filename: sourceFile,
          options: [{ checkExportedVariables: true }],
          errors: [
            {
              messageId: "missingExportDescribe",
              data: {
                name: "missingVar",
                testFile,
                kind: "variable",
                helpText: `Add 'describe("missingVar", () => { ... })' inside root 'describe("sampleFixture", () => { ... })' in '${testFile}'`,
              },
            },
          ],
        },
        {
          code: "function missingInternal() {}",
          filename: sourceFile,
          errors: [
            {
              messageId: "missingInternalDescribe",
              data: {
                name: "missingInternal",
                testFile,
                kind: "function",
                helpText: `Add 'describe("missingInternal", () => { ... })' inside root 'describe("sampleFixture", () => { ... })' in '${testFile}'`,
              },
            },
          ],
        },
        {
          code: "const missingInternalVar = () => {};",
          filename: sourceFile,
          errors: [
            {
              messageId: "missingVariableDescribe",
              data: {
                name: "missingInternalVar",
                testFile,
                kind: "variable",
                helpText: `Add 'describe("missingInternalVar", () => { ... })' inside root 'describe("sampleFixture", () => { ... })' in '${testFile}'`,
              },
            },
          ],
        },
        {
          code: "const missingInternalFnExpr = function() {};",
          filename: sourceFile,
          errors: [
            {
              messageId: "missingVariableDescribe",
              data: {
                name: "missingInternalFnExpr",
                testFile,
                kind: "variable",
                helpText: `Add 'describe("missingInternalFnExpr", () => { ... })' inside root 'describe("sampleFixture", () => { ... })' in '${testFile}'`,
              },
            },
          ],
        },
        {
          code: "class MissingInternalClass {}",
          filename: sourceFile,
          errors: [
            {
              messageId: "missingInternalDescribe",
              data: {
                name: "MissingInternalClass",
                testFile,
                kind: "function",
                helpText: `Add 'describe("MissingInternalClass", () => { ... })' inside root 'describe("sampleFixture", () => { ... })' in '${testFile}'`,
              },
            },
          ],
        },
        {
          code: "export function missingFunc() {}",
          filename: sourceFile,
          options: [{ depth: 0 }],
          errors: [
            {
              messageId: "missingExportDescribe",
              data: {
                name: "missingFunc",
                testFile,
                kind: "function",
                helpText: `Add top-level 'describe("missingFunc", () => { ... })' to '${testFile}'`,
              },
            },
          ],
        },
      ],
    });

    test("handles non-record, invalid types, and explicit boolean options in create", () => {
      expect(requireDescribePerFunctionRule.create).toBeDefined();
      if (!requireDescribePerFunctionRule.create) {
        throw new Error("create method is required");
      }

      const fakeContextNonRecord = {
        filename: "api/actions/cascadeSoftDelete.ts",
        options: ["not-an-object"],
        report: () => {},
      } as unknown as Context;
      const visitor1 = requireDescribePerFunctionRule.create(fakeContextNonRecord);
      expect(visitor1).toBeDefined();

      const fakeContextInvalidDepth = {
        filename: "api/actions/cascadeSoftDelete.ts",
        options: [
          {
            depth: "invalid",
            sourceDir: 123,
            testDir: 456,
            testSuffix: null,
            include: ["api/**", 123],
            exclude: [456],
          },
        ],
        report: () => {},
      } as unknown as Context;
      const visitor2 = requireDescribePerFunctionRule.create(fakeContextInvalidDepth);
      expect(visitor2).toBeDefined();

      const fakeContextExplicitBooleans = {
        filename: "api/actions/cascadeSoftDelete.ts",
        options: [
          {
            checkExports: true,
            checkExportedVariables: true,
            checkInternalFunctions: true,
            checkInternalVariables: true,
            sourceDir: "src",
            testDir: "tests/src",
            testSuffix: ".test",
            depth: 1,
          },
        ],
        report: () => {},
      } as unknown as Context;
      const visitor3 = requireDescribePerFunctionRule.create(fakeContextExplicitBooleans);
      expect(visitor3).toBeDefined();

      const fakeContextFalseBooleans = {
        filename: "api/actions/cascadeSoftDelete.ts",
        options: [
          {
            checkExports: false,
            checkExportedVariables: false,
            checkInternalFunctions: false,
            checkInternalVariables: false,
            depth: 0,
          },
        ],
        report: () => {},
      } as unknown as Context;
      const visitor4 = requireDescribePerFunctionRule.create(fakeContextFalseBooleans);
      expect(visitor4).toBeDefined();
    });

    test("handles declarations without parents or without identifiers", () => {
      expect(requireDescribePerFunctionRule.create).toBeDefined();
      if (!requireDescribePerFunctionRule.create) {
        throw new Error("create method is required");
      }

      const fakeContext = {
        filename: "api/actions/cascadeSoftDelete.ts",
        options: [],
        report: () => {},
      } as unknown as Context;
      const visitor = requireDescribePerFunctionRule.create(fakeContext);
      const functionHandler = (visitor as Record<string, (node: unknown) => void>)
        .FunctionDeclaration;
      const orphanNode = {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "testFunction" },
      };

      functionHandler(orphanNode);

      const exportHandler = (visitor as Record<string, (node: unknown) => void>)
        .ExportNamedDeclaration;
      exportHandler({
        type: "ExportNamedDeclaration",
        declaration: { type: "FunctionDeclaration", id: null },
      });
      exportHandler({
        type: "ExportNamedDeclaration",
        declaration: { type: "ClassDeclaration", id: null },
      });
      exportHandler({
        type: "ExportNamedDeclaration",
        declaration: { type: "FunctionDeclaration" },
      });
      exportHandler({
        type: "ExportNamedDeclaration",
        declaration: { type: "ClassDeclaration" },
      });
    });
  });
});
