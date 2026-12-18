import { isRecord, parseStringArray } from "./type-guards.js";

import type { Context } from "@oxlint/plugins";
import type { FileFilterOptions } from "./file-matcher.js";
import type { SourcePathOptions } from "./get-source-file-path.js";
import type { TestPathOptions } from "./get-test-file-path.js";

const DEFAULT_SOURCE_DIR = "src";
const DEFAULT_TEST_DIR = "tests";

function getGlobalSettings(context: Context): Record<string, unknown> {
  const settings = context.settings;
  if (!isRecord(settings)) {
    return {};
  }
  const pluginConfig = settings["vitest-strict-testing"] ?? settings["strict-testing"];
  if (isRecord(pluginConfig)) {
    return pluginConfig;
  }
  return {};
}

export function resolveEffectiveRecord(context: Context): Record<string, unknown> {
  const globalSettings = getGlobalSettings(context);
  const ruleOption =
    Array.isArray(context.options) && isRecord(context.options[0]) ? context.options[0] : {};
  return { ...globalSettings, ...ruleOption };
}

function parseStringOrNull(
  record: Record<string, unknown>,
  key: string,
): string | null | undefined {
  if (record[key] === null || typeof record[key] === "string") {
    return record[key];
  }
  return undefined;
}

function extractFilter(merged: Record<string, unknown>): FileFilterOptions {
  return {
    include: parseStringArray(merged, "include"),
    exclude: parseStringArray(merged, "exclude"),
  };
}

export function resolveFilterConfig(context: Context): FileFilterOptions {
  const merged = resolveEffectiveRecord(context);
  return extractFilter(merged);
}

function resolveSourceDir(merged: Record<string, unknown>): string {
  return parseStringOrNull(merged, "sourceDir") ?? DEFAULT_SOURCE_DIR;
}

function resolveTestDir(merged: Record<string, unknown>): string | null {
  const parsed = parseStringOrNull(merged, "testDir");
  if (parsed === null) {
    return null;
  }
  return parsed ?? DEFAULT_TEST_DIR;
}

function resolveTestSuffix(merged: Record<string, unknown>): string | undefined {
  if (typeof merged.testSuffix === "string") {
    return merged.testSuffix;
  }
  return undefined;
}

function resolveE2EDir(merged: Record<string, unknown>): string | null | undefined {
  return parseStringOrNull(merged, "e2eDir");
}

export function resolveTestPathConfig(context: Context): TestPathOptions {
  const merged = resolveEffectiveRecord(context);
  const filter = extractFilter(merged);
  return {
    ...filter,
    testDir: resolveTestDir(merged),
    sourceDir: resolveSourceDir(merged),
    e2eDir: resolveE2EDir(merged),
    testSuffix: resolveTestSuffix(merged),
  };
}

export function resolveSourcePathConfig(context: Context): SourcePathOptions {
  const merged = resolveEffectiveRecord(context);
  const filter = extractFilter(merged);
  return {
    ...filter,
    testDir: resolveTestDir(merged),
    sourceDir: resolveSourceDir(merged),
    e2eDir: resolveE2EDir(merged),
  };
}

export const DEFAULT_INTERNAL_PREFIXES = ["@/", "~/", "#"] as const;

function buildSourcePrefix(sourceDir: string): string {
  const clean = sourceDir.replaceAll("\\", "/").replaceAll(/^\/+|\/+$/g, "");
  return clean.length > 0 ? `${clean}/` : "";
}

function ensureTrailingSlash(prefix: string): string {
  return prefix.endsWith("/") ? prefix : `${prefix}/`;
}

function resolveInternalPrefixes(merged: Record<string, unknown>): readonly string[] {
  const custom = (parseStringArray(merged, "internalPrefixes") ?? []).map(ensureTrailingSlash);
  const sourcePrefix = buildSourcePrefix(resolveSourceDir(merged));
  const basePrefixes = sourcePrefix
    ? [...DEFAULT_INTERNAL_PREFIXES, sourcePrefix]
    : [...DEFAULT_INTERNAL_PREFIXES];
  return [...custom, ...basePrefixes];
}

export function resolveNoInternalViMockConfig(context: Context): {
  readonly filterOptions: FileFilterOptions;
  readonly internalPrefixes: readonly string[];
} {
  const merged = resolveEffectiveRecord(context);
  const filterOptions = extractFilter(merged);
  const internalPrefixes = resolveInternalPrefixes(merged);
  return { filterOptions, internalPrefixes };
}

function parseBoolean(value: unknown, defaultValue: boolean): boolean {
  if (typeof value === "boolean") {
    return value;
  }
  return defaultValue;
}

function parseNumber(value: unknown, defaultValue: number): number {
  if (typeof value === "number") {
    return value;
  }
  return defaultValue;
}

type TargetOptions = {
  readonly checkExports: boolean;
  readonly checkExportedVariables: boolean;
  readonly checkInternalFunctions: boolean;
  readonly checkInternalVariables: boolean;
};

function extractTargetOptions(merged: Record<string, unknown>): TargetOptions {
  return {
    checkExports: parseBoolean(merged.checkExports, true),
    checkExportedVariables: parseBoolean(merged.checkExportedVariables, false),
    checkInternalFunctions: parseBoolean(merged.checkInternalFunctions, true),
    checkInternalVariables: parseBoolean(merged.checkInternalVariables, true),
  };
}

function extractDescribePathOptions(
  merged: Record<string, unknown>,
  filter: FileFilterOptions,
): TestPathOptions {
  return {
    ...filter,
    testDir: resolveTestDir(merged),
    sourceDir: resolveSourceDir(merged),
    testSuffix: resolveTestSuffix(merged) ?? ".test",
  };
}

export type ResolvedDescribePerFunctionConfig = {
  readonly filter: FileFilterOptions;
  readonly pathOptions: TestPathOptions;
  readonly targetOptions: TargetOptions;
  readonly depth: number;
};

export function resolveDescribePerFunctionConfig(
  context: Context,
): ResolvedDescribePerFunctionConfig {
  const merged = resolveEffectiveRecord(context);
  const filter = extractFilter(merged);
  return {
    filter,
    pathOptions: extractDescribePathOptions(merged, filter),
    targetOptions: extractTargetOptions(merged),
    depth: parseNumber(merged.depth, 1),
  };
}
