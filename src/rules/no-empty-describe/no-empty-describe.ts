import { defineRule } from "@oxlint/plugins";

import {
  getStringValue,
  isDescribeCall,
  isRuleTesterRunCall,
  isTestCall,
  isTestFile,
  resolveFilterConfig,
  shouldProcessFile,
} from "../../utils/index.js";

import type { Context, ESTree, Rule } from "@oxlint/plugins";

function getDescribeTitle(node: ESTree.CallExpression): string {
  const firstArgument = node.arguments[0];
  return getStringValue(firstArgument) ?? "anonymous describe";
}

type DescribeFrame = {
  readonly node: ESTree.CallExpression;
  readonly title: string;
  testCount: number;
};

function recordTestInStack(stack: DescribeFrame[]): void {
  const current = stack.at(-1);
  if (current) {
    current.testCount += 1;
  }
}

function bubbleTestsToParent(stack: DescribeFrame[], count: number): void {
  const parent = stack.at(-1);
  if (parent) {
    parent.testCount += count;
  }
}

function reportEmptyDescribe(context: Context, frame: DescribeFrame): void {
  context.report({
    node: frame.node,
    messageId: "noEmptyDescribe",
    data: {
      describeName: frame.title,
    },
  });
}

function handleCallEnter(node: ESTree.CallExpression, stack: DescribeFrame[]): void {
  if (isDescribeCall(node)) {
    stack.push({
      node,
      title: getDescribeTitle(node),
      testCount: 0,
    });
  } else if (isTestCall(node) || isRuleTesterRunCall(node)) {
    recordTestInStack(stack);
  }
}

function handleCallExit(
  node: ESTree.CallExpression,
  stack: DescribeFrame[],
  context: Context,
): void {
  if (!isDescribeCall(node)) {
    return;
  }
  const top = stack.pop();
  if (!top) {
    return;
  }
  if (top.testCount === 0) {
    reportEmptyDescribe(context, top);
  } else {
    bubbleTestsToParent(stack, top.testCount);
  }
}

type EmptyDescribeVisitor = {
  readonly CallExpression: (node: ESTree.CallExpression) => void;
  readonly "CallExpression:exit": (node: ESTree.CallExpression) => void;
};

function createEmptyDescribeVisitor(context: Context): EmptyDescribeVisitor {
  const stack: DescribeFrame[] = [];

  return {
    CallExpression(node: ESTree.CallExpression) {
      handleCallEnter(node, stack);
    },
    "CallExpression:exit"(node: ESTree.CallExpression) {
      handleCallExit(node, stack, context);
    },
  };
}

export const noEmptyDescribeRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Disallow empty describe blocks with no tests or assertions.",
      category: "Vitest",
    },
    schema: [
      {
        type: "object",
        properties: {
          include: { type: "array", items: { type: "string" } },
          exclude: { type: "array", items: { type: "string" } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      noEmptyDescribe:
        "Describe block 'describe(\"{{ describeName }}\")' contains no tests.\nhelp: Every describe block must contain at least one test() or it() call.",
    },
  },
  create(context: Context) {
    const options = resolveFilterConfig(context);
    if (!isTestFile(context.filename) || !shouldProcessFile(context.filename, options)) {
      return {};
    }
    return createEmptyDescribeVisitor(context);
  },
});
