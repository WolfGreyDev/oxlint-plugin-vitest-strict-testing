import { defineRule } from "@oxlint/plugins";

import {
  extractModuleSpecifier,
  getMemberPropertyName,
  isInternalModule,
  isMemberExpression,
  isTestFile,
  isViObject,
  resolveNoInternalViMockConfig,
  shouldProcessFile,
} from "../../utils/index.js";

import type { Context, ESTree, Rule } from "@oxlint/plugins";

export type { NoInternalViMockOptions } from "./types.js";

function isTargetMockMethod(methodName: string): boolean {
  return methodName === "mock" || methodName === "doMock" || methodName === "importMock";
}

function isViCallee(callee: ESTree.Node): callee is ESTree.MemberExpression {
  return isMemberExpression(callee) && isViObject(callee.object);
}

function resolveMockMethod(propertyName: string | null): string | null {
  if (propertyName && isTargetMockMethod(propertyName)) {
    return propertyName;
  }
  return null;
}

function getViMockMethod(callee: ESTree.Node): string | null {
  if (!isViCallee(callee)) {
    return null;
  }
  return resolveMockMethod(getMemberPropertyName(callee));
}

function reportInternalModule(node: ESTree.CallExpression, context: Context, method: string): void {
  context.report({
    node,
    messageId: "noInternalViMock",
    data: { method },
  });
}

function checkCallExpression(
  node: ESTree.CallExpression,
  context: Context,
  internalPrefixes: readonly string[],
): void {
  const method = getViMockMethod(node.callee);
  if (!method) {
    return;
  }
  const moduleSpecifier = extractModuleSpecifier(node.arguments[0]);
  if (!moduleSpecifier || !isInternalModule(moduleSpecifier, internalPrefixes)) {
    return;
  }
  reportInternalModule(node, context, method);
}

export const noInternalViMockRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow mocking internal application modules with vi.mock() to prevent ESM cache poisoning.",
      category: "Best Practices",
    },
    schema: [
      {
        type: "object",
        properties: {
          include: { type: "array", items: { type: "string" } },
          exclude: { type: "array", items: { type: "string" } },
          internalPrefixes: { type: "array", items: { type: "string" } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      noInternalViMock:
        "Internal modules cannot be mocked with vi.{{ method }}().\nhelp: Under isolate: false, mocking internal files poisons the shared ESM cache. Use namespace imports with vi.spyOn(Module, 'method') instead.",
    },
  },
  create(context: Context) {
    const { filterOptions, internalPrefixes } = resolveNoInternalViMockConfig(context);
    if (!isTestFile(context.filename) || !shouldProcessFile(context.filename, filterOptions)) {
      return {};
    }

    return {
      CallExpression(node: ESTree.CallExpression) {
        checkCallExpression(node, context, internalPrefixes);
      },
    };
  },
});
