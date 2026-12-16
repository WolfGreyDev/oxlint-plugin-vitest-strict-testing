import { defineRule } from "@oxlint/plugins";

import {
  isIdentifier,
  isMemberExpression,
  isStringLiteral,
  shouldProcessFile,
} from "../../utils/index.js";

import type { Context, ESTree, Rule } from "@oxlint/plugins";
import type { FileFilterOptions } from "../../utils/index.js";

export type NoInternalViMockOptions = FileFilterOptions & {
  readonly internalPrefixes?: readonly string[];
};

const DEFAULT_INTERNAL_PREFIXES: readonly string[] = ["@/", "~/", "#"];

const TEST_FILE_PATTERN = /\.(test|spec)\.(js|ts|mjs|mts|jsx|tsx)$/;

function isTestFile(filename: string): boolean {
  return TEST_FILE_PATTERN.test(filename);
}

function isRelativeImport(importPath: string): boolean {
  return importPath.startsWith("./") || importPath.startsWith("../");
}

function isInternalModule(importPath: string, internalPrefixes: readonly string[]): boolean {
  if (isRelativeImport(importPath)) {
    return true;
  }
  return internalPrefixes.some((root) => importPath.startsWith(root));
}

function isViObject(node: ESTree.Node): boolean {
  return isIdentifier(node) && node.name === "vi";
}

function isMockProperty(node: ESTree.Node): boolean {
  return isIdentifier(node) && node.name === "mock";
}

function isViMockCall(callee: ESTree.Node): boolean {
  if (!isMemberExpression(callee)) {
    return false;
  }
  return isViObject(callee.object) && isMockProperty(callee.property);
}

function reportInternalModule(node: ESTree.CallExpression, context: Context): void {
  context.report({
    node,
    messageId: "noInternalViMock",
  });
}

function checkCallExpression(
  node: ESTree.CallExpression,
  context: Context,
  internalPrefixes: readonly string[],
): void {
  if (!isViMockCall(node.callee)) {
    return;
  }
  const firstArgument = node.arguments[0];
  if (!isStringLiteral(firstArgument)) {
    return;
  }
  if (isInternalModule(firstArgument.value, internalPrefixes)) {
    reportInternalModule(node, context);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseStringArray(record: Record<string, unknown> | null, key: string): string[] {
  if (!record || !Array.isArray(record[key])) {
    return [];
  }
  return record[key].filter((item): item is string => typeof item === "string");
}

function getRuleConfig(context: Context) {
  const first = context.options[0];
  const record = isRecord(first) ? first : null;
  const custom = parseStringArray(record, "internalPrefixes");
  const internalPrefixes =
    custom.length > 0 ? [...custom, ...DEFAULT_INTERNAL_PREFIXES] : DEFAULT_INTERNAL_PREFIXES;
  const filterOptions: FileFilterOptions = {
    include: parseStringArray(record, "include"),
    exclude: parseStringArray(record, "exclude"),
  };
  return { filterOptions, internalPrefixes };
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
        "Internal modules cannot be mocked with vi.mock() as it poisons the shared ESM cache. Use vi.spyOn() instead.",
    },
  },
  create(context: Context) {
    const { filterOptions, internalPrefixes } = getRuleConfig(context);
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
