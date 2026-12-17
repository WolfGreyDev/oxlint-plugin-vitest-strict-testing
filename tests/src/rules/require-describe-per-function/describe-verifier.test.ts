import { describe, expect, test } from "vitest";

import {
  checkMissingDescribes,
  verifyTargetDescribes,
} from "../../../../src/rules/require-describe-per-function/describe-verifier.js";

import type { Context, ESTree } from "@oxlint/plugins";
import type { TargetMeta } from "../../../../src/rules/require-describe-per-function/ast-handlers.js";
import type { VerifyInfo } from "../../../../src/rules/require-describe-per-function/describe-verifier.js";

function createFakeContext(): Context & { readonly reports: unknown[] } {
  const reports: unknown[] = [];
  return {
    filename: "/app/src/example.ts",
    report(data: unknown) {
      reports.push(data);
    },
    reports,
  } as unknown as Context & { readonly reports: unknown[] };
}

const dummyNode = { type: "Identifier", name: "dummy" } as unknown as ESTree.Node;

describe("describe-verifier", () => {
  describe("verifyTargetDescribes", () => {
    test("reports missing describe block for target not found in describeBlocks", () => {
      const fakeContext = createFakeContext();
      const targets = new Map<string, TargetMeta>([
        ["myFunc", { node: dummyNode, kind: "internal function" }],
      ]);
      const info: VerifyInfo = {
        context: fakeContext,
        describeBlocks: new Set<string>(["otherFunc"]),
        relativeTestFile: "tests/example.test.ts",
        fileBase: "example",
        depth: 1,
      };

      verifyTargetDescribes(targets, info);
      expect(fakeContext.reports).toHaveLength(1);
      expect(fakeContext.reports[0]).toMatchObject({
        messageId: "missingInternalDescribe",
      });
    });

    test("does not report when target exists in describeBlocks", () => {
      const fakeContext = createFakeContext();
      const targets = new Map<string, TargetMeta>([
        ["myFunc", { node: dummyNode, kind: "internal function" }],
      ]);
      const info: VerifyInfo = {
        context: fakeContext,
        describeBlocks: new Set<string>(["myFunc"]),
        relativeTestFile: "tests/example.test.ts",
        fileBase: "example",
        depth: 1,
      };

      verifyTargetDescribes(targets, info);
      expect(fakeContext.reports).toHaveLength(0);
    });

    test("formats root-level help text when depth is 0", () => {
      const fakeContext = createFakeContext();
      const targets = new Map<string, TargetMeta>([
        ["myFunc", { node: dummyNode, kind: "exported function" }],
      ]);
      const info: VerifyInfo = {
        context: fakeContext,
        describeBlocks: new Set<string>(),
        relativeTestFile: "tests/example.test.ts",
        fileBase: "example",
        depth: 0,
      };

      verifyTargetDescribes(targets, info);
      expect(fakeContext.reports).toHaveLength(1);
      expect(fakeContext.reports[0]).toMatchObject({
        messageId: "missingExportDescribe",
      });
    });

    test("reports variable describe for internal variable kind", () => {
      const fakeContext = createFakeContext();
      const targets = new Map<string, TargetMeta>([
        ["myVar", { node: dummyNode, kind: "internal variable" }],
      ]);
      const info: VerifyInfo = {
        context: fakeContext,
        describeBlocks: new Set<string>(),
        relativeTestFile: "tests/example.test.ts",
        fileBase: "example",
        depth: 1,
      };

      verifyTargetDescribes(targets, info);
      expect(fakeContext.reports).toHaveLength(1);
      expect(fakeContext.reports[0]).toMatchObject({
        messageId: "missingVariableDescribe",
      });
    });
  });

  describe("checkMissingDescribes", () => {
    test("early-exits when targets map is empty", () => {
      const fakeContext = createFakeContext();
      const targets = new Map<string, TargetMeta>();
      checkMissingDescribes(fakeContext, targets, {
        testFile: "fixtures/sampleFixture.test.ts",
        depth: 1,
      });
      expect(fakeContext.reports).toHaveLength(0);
    });

    test("early-exits when testFile does not exist on disk", () => {
      const fakeContext = createFakeContext();
      const targets = new Map<string, TargetMeta>([
        ["myFunc", { node: dummyNode, kind: "exported function" }],
      ]);
      checkMissingDescribes(fakeContext, targets, {
        testFile: "/non/existent/path/neverExists12345.test.ts",
        depth: 1,
      });
      expect(fakeContext.reports).toHaveLength(0);
    });

    test("reads existing test file and verifies targets against describe blocks", () => {
      const fakeContext = createFakeContext();
      const targets = new Map<string, TargetMeta>([
        ["sampleFixture", { node: dummyNode, kind: "exported function" }],
      ]);
      checkMissingDescribes(fakeContext, targets, {
        testFile: "fixtures/sampleFixture.test.ts",
        depth: 1,
      });
      expect(fakeContext.reports).toHaveLength(0);
    });
  });
});
