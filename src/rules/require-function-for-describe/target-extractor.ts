import fs from "node:fs";

import { collectReexports, RESERVED_KEYWORDS } from "./reexport-scanner.js";

const EXPORT_REGEX =
  /export\s+(?:async\s+)?(?:const|let|var|function|class|type|interface)\s+([a-zA-Z0-9_]+)/g;
const EXPORT_DEFAULT_REGEX = /export\s+default\s+([a-zA-Z0-9_]+)/g;
const FUNCTION_REGEX = /(?:^|\n)(?:export\s+)?(?:async\s+)?function\s+([a-zA-Z0-9_]+)/g;
const ARROW_REGEX =
  /(?:^|\n)(?:export\s+)?(?:const|let|var)\s+([a-zA-Z0-9_]+)\s*=\s*(?:async\s*)?(?:<[^>]*>\s*)?(?:\([^)]*\)|[a-zA-Z0-9_]+)\s*(?::(?:(?!const|let|var|export)[\s\S])*?)?\s*=>/g;
const FUNCTION_EXPRESSION_REGEX =
  /(?:^|\n)(?:export\s+)?(?:const|let|var)\s+([a-zA-Z0-9_]+)\s*=\s*(?:async\s*)?(?:<[^>]*>\s*)?function/g;
const CLASS_REGEX = /(?:^|\n)(?:export\s+)?(?:default\s+)?class\s+([a-zA-Z0-9_]+)/g;
const METHOD_REGEX =
  /(?:^|\n)\s*(?:static\s+)?(?:async\s+)?(?:get\s+|set\s+)?([a-zA-Z0-9_]+)\s*(?:<[^>]*>)?\s*\([^)]*\)\s*(?::\s*[^{]+)?\s*\{/g;

export type TargetExtractOptions = {
  readonly checkExports?: boolean;
  readonly checkInternalFunctions?: boolean;
  readonly checkInternalVariables?: boolean;
  readonly checkReexports?: boolean;
};

export function stripComments(code: string): string {
  return code.replaceAll(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
}

function collectRegexMatches(sourceCode: string, regex: RegExp, targets: Set<string>): void {
  const regularExpression = new RegExp(regex.source, regex.flags);
  let match = regularExpression.exec(sourceCode);
  while (match !== null) {
    if (!RESERVED_KEYWORDS.has(match[1])) {
      targets.add(match[1]);
    }
    match = regularExpression.exec(sourceCode);
  }
}

function collectVariables(sourceCode: string, checkVariables: boolean, targets: Set<string>): void {
  if (!checkVariables) {
    return;
  }
  collectRegexMatches(sourceCode, ARROW_REGEX, targets);
  collectRegexMatches(sourceCode, FUNCTION_EXPRESSION_REGEX, targets);
}

function collectFunctions(
  sourceCode: string,
  options: TargetExtractOptions,
  targets: Set<string>,
): void {
  if (options.checkExports) {
    collectRegexMatches(sourceCode, EXPORT_REGEX, targets);
    collectRegexMatches(sourceCode, EXPORT_DEFAULT_REGEX, targets);
  }
  if (options.checkInternalFunctions) {
    collectRegexMatches(sourceCode, FUNCTION_REGEX, targets);
  }
}

function collectClassAndMethods(cleanCode: string, targets: Set<string>): void {
  collectRegexMatches(cleanCode, CLASS_REGEX, targets);
  collectRegexMatches(cleanCode, METHOD_REGEX, targets);
}

export function collectSourceTargets(
  sourceCode: string,
  options: TargetExtractOptions,
): Set<string> {
  const targets = new Set<string>();
  const cleanCode = stripComments(sourceCode);
  collectFunctions(cleanCode, options, targets);
  collectVariables(cleanCode, options.checkInternalVariables ?? true, targets);
  collectClassAndMethods(cleanCode, targets);
  if (options.checkReexports) {
    collectReexports(cleanCode, targets);
  }
  return targets;
}

export function extractFileTargets(
  sourceFilePath: string,
  options: TargetExtractOptions,
): Set<string> {
  if (!fs.existsSync(sourceFilePath)) {
    return new Set<string>();
  }
  const sourceCode = fs.readFileSync(sourceFilePath, "utf8");
  return collectSourceTargets(sourceCode, options);
}
