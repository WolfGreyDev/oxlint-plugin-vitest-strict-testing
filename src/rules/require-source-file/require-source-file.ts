import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import { defineRule } from "@oxlint/plugins";

import {
  getSourceFilePath,
  isE2EFilePath,
  resolveSourcePathConfig,
  shouldProcessFile,
} from "../../utils/index.js";

import type { Context, ESTree, Rule } from "@oxlint/plugins";
import type { FileFilterOptions, SourcePathOptions } from "../../utils/index.js";

export type RequireSourceFileOptions = FileFilterOptions & SourcePathOptions;

function checkMissingSourceFile(
  node: ESTree.Program,
  context: Context,
  sourceFilePath: string,
): void {
  if (fs.existsSync(sourceFilePath)) {
    return;
  }
  const relativeSourcePath = path.relative(process.cwd(), sourceFilePath);
  context.report({
    node,
    messageId: "missingSourceFile",
    data: { sourcePath: relativeSourcePath },
  });
}

export const requireSourceFileRule: Rule = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description: "Ensure test files have a corresponding source file.",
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
          e2eDir: { type: ["string", "null"] },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      missingSourceFile:
        "Test file has no corresponding source file at '{{ sourcePath }}'.\nhelp: Verify the test file location or create '{{ sourcePath }}'.",
    },
  },
  create(context: Context) {
    const options = resolveSourcePathConfig(context);
    if (
      isE2EFilePath(context.filename, options.e2eDir) ||
      !shouldProcessFile(context.filename, options)
    ) {
      return {};
    }

    const sourceFilePath = getSourceFilePath(context.filename, options);

    return {
      Program(node: ESTree.Program) {
        checkMissingSourceFile(node, context, sourceFilePath);
      },
    };
  },
});
