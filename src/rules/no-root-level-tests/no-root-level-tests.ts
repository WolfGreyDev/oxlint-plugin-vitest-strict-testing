import path from "node:path";
import process from "node:process";

import { defineRule } from "@oxlint/plugins";

import {
  getSourceFilePath,
  getStringValue,
  isDescribeCall,
  isE2EFilePath,
  isTestCall,
  isTestFile,
  resolveSourcePathConfig,
  shouldProcessFile,
} from "../../utils/index.js";

import type { Context, ESTree, Rule } from "@oxlint/plugins";
import type { SourcePathOptions } from "../../utils/index.js";

const ZERO_DEPTH = 0;
const ROOT_DEPTH = 1;

function getDescribeTitle(node: ESTree.CallExpression): string {
  const firstArgument = node.arguments[0];
  return getStringValue(firstArgument) ?? "root";
}

type RuleInfo = {
  readonly context: Context;
  readonly relativeSourcePath: string;
  readonly fileBase: string;
};

type DepthState = {
  readonly depth: number;
  readonly rootName: string;
};

function getRuleInfo(context: Context, options: SourcePathOptions): RuleInfo {
  const sourceFilePath = getSourceFilePath(context.filename, options);
  const relativeSourcePath = path.relative(process.cwd(), sourceFilePath);
  const fileBase = path.parse(sourceFilePath).name.replace(/\.(test|spec)$/, "");
  return { context, relativeSourcePath, fileBase };
}

function reportRootTest(node: ESTree.CallExpression, info: RuleInfo, rootName: string): void {
  info.context.report({
    node,
    messageId: "noRootLevelTest",
    data: {
      rootName,
      sourcePath: info.relativeSourcePath,
    },
  });
}

function reportTopLevelTest(node: ESTree.CallExpression, info: RuleInfo): void {
  info.context.report({
    node,
    messageId: "noTopLevelTest",
    data: {
      fileBase: info.fileBase,
    },
  });
}

function checkTestCallDepth(node: ESTree.CallExpression, state: DepthState, info: RuleInfo): void {
  if (state.depth === ZERO_DEPTH) {
    reportTopLevelTest(node, info);
  } else if (state.depth === ROOT_DEPTH) {
    reportRootTest(node, info, state.rootName);
  }
}

type NoRootVisitor = {
  readonly CallExpression: (node: ESTree.CallExpression) => void;
  readonly "CallExpression:exit": (node: ESTree.CallExpression) => void;
};

function createNoRootVisitor(info: RuleInfo): NoRootVisitor {
  let depth = 0;
  let rootName = "";

  return {
    CallExpression(node: ESTree.CallExpression) {
      if (isDescribeCall(node)) {
        if (depth === ZERO_DEPTH) {
          rootName = getDescribeTitle(node);
        }
        depth += 1;
      } else if (isTestCall(node)) {
        checkTestCallDepth(node, { depth, rootName }, info);
      }
    },
    "CallExpression:exit"(node: ESTree.CallExpression) {
      if (isDescribeCall(node)) {
        depth -= 1;
        if (depth === ZERO_DEPTH) {
          rootName = "";
        }
      }
    },
  };
}

export const noRootLevelTestsRule: Rule = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Forbid test() or it() directly in root describe without a unit describe wrapper.",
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
      noRootLevelTest:
        "Tests cannot be placed directly inside root describe('{{ rootName }}'). Tests must be grouped inside a unit describe for the function or class they exercise.\nhelp: Wrap this test in a describe block for the function or class it exercises in '{{ sourcePath }}', e.g.: describe(\"<functionName>\", () => { test(...) }).",
      noTopLevelTest:
        'Tests cannot be placed outside a describe block.\nhelp: Wrap tests in \'describe("{{ fileBase }}", () => { describe("<functionName>", () => { ... }) })\'.',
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
    const info = getRuleInfo(context, options);
    return createNoRootVisitor(info);
  },
});
