import path from "node:path";
import process from "node:process";

import { defineRule } from "@oxlint/plugins";

import {
  getSourceFilePath,
  getStringValue,
  isDescribeCall,
  isE2EFilePath,
  isTestFile,
  resolveSourcePathConfig,
  shouldProcessFile,
} from "../../utils/index.js";

import type { Context, ESTree, Rule } from "@oxlint/plugins";
import type { SourcePathOptions } from "../../utils/index.js";

const ROOT_DEPTH = 0;

function getDescribeTitle(node: ESTree.CallExpression): string | null {
  const firstArgument = node.arguments[0];
  return getStringValue(firstArgument);
}

function getExpectedBaseName(sourceFilePath: string): string {
  const parsed = path.parse(sourceFilePath);
  return parsed.name.replace(/\.(test|spec)$/, "");
}

function getRelativeSourceWithoutExtension(sourceFilePath: string): string {
  const relativePath = path.relative(process.cwd(), sourceFilePath);
  const parsed = path.parse(relativePath);
  return path.join(parsed.dir, parsed.name).replaceAll("\\", "/");
}

function isTitleMatching(
  title: string,
  cleanBase: string,
  relativeWithoutExtension: string,
): boolean {
  if (title === cleanBase || title === relativeWithoutExtension) {
    return true;
  }
  const basePrefix = `${cleanBase} `;
  const relativePrefix = `${relativeWithoutExtension} `;
  return title.startsWith(basePrefix) || title.startsWith(relativePrefix);
}

type RootCheckContext = {
  readonly context: Context;
  readonly cleanBase: string;
  readonly relativeWithoutExtension: string;
};

function validateRootDescribe(node: ESTree.CallExpression, checkContext: RootCheckContext): void {
  const title = getDescribeTitle(node);
  if (!title) {
    return;
  }
  if (!isTitleMatching(title, checkContext.cleanBase, checkContext.relativeWithoutExtension)) {
    checkContext.context.report({
      node,
      messageId: "mismatchedRootDescribe",
      data: {
        expectedName: checkContext.cleanBase,
        describeName: title,
      },
    });
  }
}

function reportMissingRoot(checkContext: RootCheckContext, node: ESTree.Program): void {
  checkContext.context.report({
    node,
    messageId: "missingRootDescribe",
    data: { expectedName: checkContext.cleanBase },
  });
}

function reportMultipleRoots(node: ESTree.CallExpression, checkContext: RootCheckContext): void {
  checkContext.context.report({
    node,
    messageId: "multipleRootDescribes",
    data: { expectedName: checkContext.cleanBase },
  });
}

function buildCheckContext(context: Context, options: SourcePathOptions): RootCheckContext {
  const sourceFilePath = getSourceFilePath(context.filename, options);
  const cleanBase = getExpectedBaseName(sourceFilePath);
  const relativeWithoutExtension = getRelativeSourceWithoutExtension(sourceFilePath);
  return { context, cleanBase, relativeWithoutExtension };
}

function checkRootCount(count: number, checkContext: RootCheckContext, node: ESTree.Program): void {
  if (count === 0) {
    reportMissingRoot(checkContext, node);
  }
}

function handleRootDescribe(
  node: ESTree.CallExpression,
  checkContext: RootCheckContext,
  rootCount: number,
): void {
  if (rootCount === 1) {
    validateRootDescribe(node, checkContext);
  } else {
    reportMultipleRoots(node, checkContext);
  }
}

type RootVisitor = {
  readonly CallExpression: (node: ESTree.CallExpression) => void;
  readonly "CallExpression:exit": (node: ESTree.CallExpression) => void;
  readonly "Program:exit": (node: ESTree.Program) => void;
};

function createRootVisitor(checkContext: RootCheckContext): RootVisitor {
  let depth = 0;
  let rootCount = 0;

  return {
    CallExpression(node: ESTree.CallExpression) {
      if (!isDescribeCall(node)) {
        return;
      }
      if (depth === ROOT_DEPTH) {
        rootCount += 1;
        handleRootDescribe(node, checkContext, rootCount);
      }
      depth += 1;
    },
    "CallExpression:exit"(node: ESTree.CallExpression) {
      if (isDescribeCall(node)) {
        depth -= 1;
      }
    },
    "Program:exit"(node: ESTree.Program) {
      checkRootCount(rootCount, checkContext, node);
    },
  };
}

export const requireRootDescribeMatchFileRule: Rule = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description: "Ensure the top-level describe block in a test matches the source file name.",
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
      mismatchedRootDescribe:
        "Root describe block must match the source file name '{{ expectedName }}'. Got 'describe(\"{{ describeName }}\")'.\nhelp: Change the top-level describe to 'describe(\"{{ expectedName }}\", () => { ... })'.",
      missingRootDescribe:
        "Test file must contain a root describe block matching the source file name '{{ expectedName }}'.\nhelp: Wrap tests in 'describe(\"{{ expectedName }}\", () => { ... })'.",
      multipleRootDescribes:
        "Test file must contain exactly one root describe block matching '{{ expectedName }}'. Found additional top-level describe block.\nhelp: Combine all tests under a single root 'describe(\"{{ expectedName }}\", () => { ... })' block.",
    },
  },
  create(context: Context) {
    const options = resolveSourcePathConfig(context);
    if (
      !isTestFile(context.filename) ||
      isE2EFilePath(context.filename, options.e2eDir) ||
      !shouldProcessFile(context.filename, options)
    ) {
      return {};
    }
    const checkContext = buildCheckContext(context, options);
    return createRootVisitor(checkContext);
  },
});
