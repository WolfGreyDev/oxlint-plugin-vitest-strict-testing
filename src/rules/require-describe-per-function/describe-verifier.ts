import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import type { Context } from "@oxlint/plugins";
import type { TargetMeta } from "./ast-handlers.js";

type MissingDescribeInfo = {
  readonly name: string;
  readonly meta: TargetMeta;
  readonly relativeTestFile: string;
  readonly fileBase: string;
  readonly depth: number;
};

export type VerifyInfo = {
  readonly context: Context;
  readonly describeBlocks: Set<string>;
  readonly relativeTestFile: string;
  readonly fileBase: string;
  readonly depth: number;
};

const ZERO_DEPTH = 0;
const DESCRIBE_REGEX = /describe(?:\.[a-zA-Z0-9_]+)?\s*\(\s*[`'"](.*?)[`'"]/g;

function stripComments(code: string): string {
  return code.replaceAll(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
}

function getDescribeBlocks(testCode: string): Set<string> {
  const blocks = new Set<string>();
  const cleanCode = stripComments(testCode);
  const regex = new RegExp(DESCRIBE_REGEX.source, DESCRIBE_REGEX.flags);
  let match = regex.exec(cleanCode);
  while (match !== null) {
    blocks.add(match[1]);
    match = regex.exec(cleanCode);
  }
  return blocks;
}

function getMessageId(kind: TargetMeta["kind"]): string {
  if (kind === "internal function") {
    return "missingInternalDescribe";
  }
  if (kind === "internal variable") {
    return "missingVariableDescribe";
  }
  return "missingExportDescribe";
}

function buildHelpText(info: MissingDescribeInfo): string {
  if (info.depth === ZERO_DEPTH) {
    return `Add top-level 'describe("${info.name}", () => { ... })' to '${info.relativeTestFile}'`;
  }
  return `Add 'describe("${info.name}", () => { ... })' inside root 'describe("${info.fileBase}", () => { ... })' in '${info.relativeTestFile}'`;
}

function reportMissingDescribe(context: Context, info: MissingDescribeInfo): void {
  const messageId = getMessageId(info.meta.kind);
  const helpText = buildHelpText(info);
  context.report({
    node: info.meta.node,
    messageId,
    data: {
      name: info.name,
      testFile: info.relativeTestFile,
      kind: info.meta.kind.replace("exported ", ""),
      helpText,
    },
  });
}

export function verifyTargetDescribes(targets: Map<string, TargetMeta>, info: VerifyInfo): void {
  for (const [name, meta] of targets.entries()) {
    if (!info.describeBlocks.has(name)) {
      reportMissingDescribe(info.context, {
        name,
        meta,
        relativeTestFile: info.relativeTestFile,
        fileBase: info.fileBase,
        depth: info.depth,
      });
    }
  }
}

export type CheckConfig = {
  readonly testFile: string;
  readonly depth: number;
};

export function checkMissingDescribes(
  context: Context,
  targets: Map<string, TargetMeta>,
  config: CheckConfig,
): void {
  if (targets.size === 0 || !fs.existsSync(config.testFile)) {
    return;
  }
  const testCode = fs.readFileSync(config.testFile, "utf8");
  const describeBlocks = getDescribeBlocks(testCode);
  const relativeTestFile = path.relative(process.cwd(), config.testFile);
  const fileBase = path.parse(context.filename).name.replace(/\.(test|spec)$/, "");
  verifyTargetDescribes(targets, {
    context,
    describeBlocks,
    relativeTestFile,
    fileBase,
    depth: config.depth,
  });
}
