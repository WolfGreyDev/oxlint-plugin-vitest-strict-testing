import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import { defineRule } from "@oxlint/plugins";

import { getTestFilePath, resolveTestPathConfig, shouldProcessFile } from "../../utils/index.js";

import type { Context, ESTree, Rule } from "@oxlint/plugins";
import type { FileFilterOptions, TestPathOptions } from "../../utils/index.js";

export type RequireTestFileOptions = FileFilterOptions & TestPathOptions;

function checkMissingTestFile(node: ESTree.Program, context: Context, testFilePath: string): void {
  if (fs.existsSync(testFilePath)) {
    return;
  }
  const relativeTestPath = path.relative(process.cwd(), testFilePath);
  context.report({
    node,
    messageId: "missingTestFile",
    data: { testPath: relativeTestPath },
  });
}

function isTestPath(normalized: string): boolean {
  return (
    normalized.includes("/tests/") ||
    normalized.startsWith("tests/") ||
    normalized.includes(".test.") ||
    normalized.includes(".spec.")
  );
}

function isSourceFile(filename: string): boolean {
  if (!filename.endsWith(".ts") && !filename.endsWith(".tsx")) {
    return false;
  }
  return !isTestPath(filename.replaceAll("\\", "/"));
}

export const requireTestFileRule: Rule = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description: "Ensure source files have a corresponding test file.",
      category: "Architecture",
    },
    schema: [
      {
        type: "object",
        properties: {
          include: { type: "array", items: { type: "string" } },
          exclude: { type: "array", items: { type: "string" } },
          testDir: { type: ["string", "null"] },
          sourceDir: { type: ["string", "null"] },
          testSuffix: { type: "string" },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      missingTestFile:
        "Source file has no corresponding test file at '{{ testPath }}'.\nhelp: Create '{{ testPath }}' to test this source module.",
    },
  },
  create(context: Context) {
    const options = resolveTestPathConfig(context);
    if (!isSourceFile(context.filename) || !shouldProcessFile(context.filename, options)) {
      return {};
    }

    const testFilePath = getTestFilePath(context.filename, options);

    return {
      Program(node: ESTree.Program) {
        checkMissingTestFile(node, context, testFilePath);
      },
    };
  },
});
