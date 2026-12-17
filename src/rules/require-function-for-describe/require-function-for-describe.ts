import path from "node:path";
import process from "node:process";

import { defineRule } from "@oxlint/plugins";

import {
  getSourceFilePath,
  getStringValue,
  isDescribeCall,
  isE2EFilePath,
  isTestFile,
  resolveFilterConfig,
  resolveSourcePathConfig,
  shouldProcessFile,
} from "../../utils/index.js";
import { extractFileTargets } from "./target-extractor.js";

import type { Context, ESTree, Rule } from "@oxlint/plugins";
import type { FileFilterOptions } from "../../utils/index.js";
import type { TargetExtractOptions } from "./target-extractor.js";

export type RuleOptions = TargetExtractOptions &
  FileFilterOptions & {
    readonly depth?: number;
  };

type ValidationContext = {
  readonly context: Context;
  readonly targets: Set<string>;
  readonly relativeSourcePath: string;
  readonly fileBase: string;
  readonly fileName: string;
  readonly targetDepth: number;
};

const DEFAULT_DEPTH = 1;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseOptionBoolean(record: Record<string, unknown> | null, key: string): boolean {
  if (record && key in record) {
    return record[key] !== false;
  }
  return true;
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

function getRuleOptions(context: Context): Required<RuleOptions> {
  const filter = resolveFilterConfig(context);
  const first = context.options[0];
  const record = isRecord(first) ? first : null;
  return {
    include: filter.include ? [...filter.include] : [],
    exclude: filter.exclude ? [...filter.exclude] : [],
    checkExports: parseOptionBoolean(record, "checkExports"),
    checkInternalFunctions: parseOptionBoolean(record, "checkInternalFunctions"),
    checkInternalVariables: parseOptionBoolean(record, "checkInternalVariables"),
    checkReexports: parseOptionBoolean(record, "checkReexports"),
    depth: parseOptionNumber(record, "depth", DEFAULT_DEPTH),
  };
}

function getDescribeName(node: ESTree.CallExpression): string | null {
  const firstArgument = node.arguments[0];
  return getStringValue(firstArgument);
}

function formatAvailableTargets(targets: Set<string>): string {
  if (targets.size === 0) {
    return "(none found)";
  }
  return [...targets].join(", ");
}

function buildNestingTemplate(info: ValidationContext, describeName: string): string {
  if (info.targetDepth === 0) {
    return `describe("<functionName>", () => {\n    describe("${describeName}", () => {\n      // tests here\n    });\n  });`;
  }
  return `describe("${info.fileBase}", () => {\n    describe("<functionName>", () => {\n      describe("${describeName}", () => {\n        // tests here\n      });\n    });\n  });`;
}

function validateDescribe(node: ESTree.CallExpression, info: ValidationContext): void {
  const describeName = getDescribeName(node);
  if (!describeName || info.targets.has(describeName)) {
    return;
  }
  const levelLabel = info.targetDepth === 0 ? "Root" : `Level ${info.targetDepth}`;
  const nestingTemplate = buildNestingTemplate(info, describeName);
  info.context.report({
    node,
    messageId: "orphanDescribe",
    data: {
      describeName,
      sourcePath: info.relativeSourcePath,
      fileBase: info.fileBase,
      fileName: info.fileName,
      availableTargets: formatAvailableTargets(info.targets),
      levelLabel,
      nestingTemplate,
    },
  });
}

type DescribeVisitor = {
  readonly CallExpression: (node: ESTree.CallExpression) => void;
  readonly "CallExpression:exit": (node: ESTree.CallExpression) => void;
};

function createDescribeVisitor(info: ValidationContext): DescribeVisitor {
  let depth = 0;
  return {
    CallExpression(node: ESTree.CallExpression) {
      if (!isDescribeCall(node)) {
        return;
      }
      if (depth === info.targetDepth) {
        validateDescribe(node, info);
      }
      depth += 1;
    },
    "CallExpression:exit"(node: ESTree.CallExpression) {
      if (isDescribeCall(node)) {
        depth -= 1;
      }
    },
  };
}

function buildValidationContext(context: Context): ValidationContext {
  const sourcePathOptions = resolveSourcePathConfig(context);
  const sourceFilePath = getSourceFilePath(context.filename, sourcePathOptions);
  const options = getRuleOptions(context);
  const targets = extractFileTargets(sourceFilePath, options);
  const relativeSourcePath = path.relative(process.cwd(), sourceFilePath);
  const fileBase = path.parse(sourceFilePath).name.replace(/\.(test|spec)$/, "");
  const fileName = path.basename(sourceFilePath);
  return {
    context,
    targets,
    relativeSourcePath,
    fileBase,
    fileName,
    targetDepth: options.depth,
  };
}

export const requireFunctionForDescribeRule: Rule = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Ensure unit describe blocks in test files correspond to real declarations in the source module.",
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
          checkInternalFunctions: { type: "boolean" },
          checkInternalVariables: { type: "boolean" },
          checkReexports: { type: "boolean" },
          depth: { type: "integer", minimum: 0 },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      orphanDescribe:
        "{{ levelLabel }} describe block 'describe(\"{{ describeName }}\")' does not match any function or class in '{{ sourcePath }}'.\nhelp: {{ levelLabel }} describe blocks are reserved for unit declarations. If this is a scenario, edge case, or bug fix, nest it inside the corresponding function's describe block:\n\n  {{ nestingTemplate }}\n\nAvailable declarations in {{ fileName }}: {{ availableTargets }}",
    },
  },
  create(context: Context) {
    const options = getRuleOptions(context);
    const sourcePathOptions = resolveSourcePathConfig(context);
    if (
      !isTestFile(context.filename) ||
      isE2EFilePath(context.filename, sourcePathOptions.e2eDir) ||
      !shouldProcessFile(context.filename, options)
    ) {
      return {};
    }
    const info = buildValidationContext(context);
    return createDescribeVisitor(info);
  },
});
