import { defineRule } from "@oxlint/plugins";

import { getTestFilePath, shouldProcessFile } from "../../utils/index.js";
import {
  handleExportNamedDeclaration,
  handleInternalVariable,
  handleNamedDeclaration,
} from "./ast-handlers.js";
import { checkMissingDescribes } from "./describe-verifier.js";

import type { Context, ESTree, Rule } from "@oxlint/plugins";
import type { FileFilterOptions, TestPathOptions } from "../../utils/index.js";
import type { TargetHandlerOptions, TargetMeta } from "./ast-handlers.js";

export type RuleOptions = FileFilterOptions &
  TestPathOptions &
  TargetHandlerOptions & {
    readonly depth: number;
  };

const DEFAULT_DEPTH = 1;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseOptionBoolean(
  record: Record<string, unknown> | null,
  key: string,
  defaultValue = true,
): boolean {
  if (record && key in record) {
    return record[key] !== false;
  }
  return defaultValue;
}

function parseOptionNumber(
  record: Record<string, unknown> | null,
  key: string,
  defaultValue: number,
): number {
  if (record && typeof record[key] === "number") {
    return record[key];
  }
  return defaultValue;
}

function parseStringArray(record: Record<string, unknown> | null, key: string): string[] {
  if (!record || !Array.isArray(record[key])) {
    return [];
  }
  return record[key].filter((item): item is string => typeof item === "string");
}

function parseString(
  record: Record<string, unknown> | null,
  key: string,
  defaultValue: string,
): string {
  if (record && typeof record[key] === "string") {
    return record[key];
  }
  return defaultValue;
}

function getFilterOptions(record: Record<string, unknown> | null): Required<FileFilterOptions> {
  return {
    include: parseStringArray(record, "include"),
    exclude: parseStringArray(record, "exclude"),
  };
}

function getPathOptions(record: Record<string, unknown> | null): TestPathOptions {
  return {
    include: parseStringArray(record, "include"),
    exclude: parseStringArray(record, "exclude"),
    testDir: parseString(record, "testDir", "tests/src"),
    sourceDir: parseString(record, "sourceDir", "src"),
    testSuffix: parseString(record, "testSuffix", ".test"),
  };
}

function getTargetOptions(record: Record<string, unknown> | null): TargetHandlerOptions {
  return {
    checkExports: parseOptionBoolean(record, "checkExports", true),
    checkExportedVariables: parseOptionBoolean(record, "checkExportedVariables", false),
    checkInternalFunctions: parseOptionBoolean(record, "checkInternalFunctions", true),
    checkInternalVariables: parseOptionBoolean(record, "checkInternalVariables", true),
  };
}

function getRuleOptions(context: Context): RuleOptions {
  const first = context.options[0];
  const record = isRecord(first) ? first : null;
  return {
    ...getFilterOptions(record),
    ...getPathOptions(record),
    ...getTargetOptions(record),
    depth: parseOptionNumber(record, "depth", DEFAULT_DEPTH),
  };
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

type VisitorContext = {
  readonly context: Context;
  readonly options: RuleOptions;
  readonly testFile: string;
};

function createDescribePerFunctionVisitor(info: VisitorContext) {
  const targets = new Map<string, TargetMeta>();
  return {
    FunctionDeclaration(node: ESTree.Node) {
      handleNamedDeclaration(node, targets, info.options.checkInternalFunctions);
    },
    ClassDeclaration(node: ESTree.Node) {
      handleNamedDeclaration(node, targets, info.options.checkInternalFunctions);
    },
    VariableDeclaration(node: ESTree.VariableDeclaration) {
      handleInternalVariable(node, targets, info.options.checkInternalVariables);
    },
    ExportNamedDeclaration(node: ESTree.ExportNamedDeclaration) {
      handleExportNamedDeclaration(node, targets, info.options);
    },
    "Program:exit"() {
      checkMissingDescribes(info.context, targets, {
        testFile: info.testFile,
        depth: info.options.depth,
      });
    },
  };
}

export const requireDescribePerFunctionRule: Rule = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description: "Require a describe block in test file for each declared function/variable.",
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
          checkExports: { type: "boolean" },
          checkExportedVariables: { type: "boolean" },
          checkInternalFunctions: { type: "boolean" },
          checkInternalVariables: { type: "boolean" },
          depth: { type: "integer", minimum: 0 },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      missingInternalDescribe:
        "Missing test suite for internal function '{{ name }}'. Expected '{{ testFile }}' to contain a matching describe block.\nhelp: {{ helpText }} to group tests exercising this function (internal functions can remain unexported and be tested through caller actions).",
      missingExportDescribe:
        "Missing test suite for exported {{ kind }} '{{ name }}'. Expected '{{ testFile }}' to contain a matching describe block.\nhelp: {{ helpText }}.",
      missingVariableDescribe:
        "Missing test suite for internal variable '{{ name }}'. Expected '{{ testFile }}' to contain a matching describe block.\nhelp: {{ helpText }} to group tests exercising this variable (internal variables can remain unexported).",
    },
  },
  create(context: Context) {
    const options = getRuleOptions(context);
    if (!isSourceFile(context.filename) || !shouldProcessFile(context.filename, options)) {
      return {};
    }

    const testFile = getTestFilePath(context.filename, options);
    return createDescribePerFunctionVisitor({ context, options, testFile });
  },
});
