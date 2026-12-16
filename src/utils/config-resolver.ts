import type { Context } from "@oxlint/plugins";
import type { FileFilterOptions } from "./file-matcher.js";
import type { SourcePathOptions } from "./get-source-file-path.js";
import type { TestPathOptions } from "./get-test-file-path.js";

const DEFAULT_SOURCE_DIR = "src";
const DEFAULT_TEST_DIR = "tests";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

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

function parseStringArray(
  record: Record<string, unknown>,
  key: string,
): readonly string[] | undefined {
  if (!Array.isArray(record[key])) {
    return undefined;
  }
  return record[key].filter((item): item is string => typeof item === "string");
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

export function resolveFilterConfig(context: Context): FileFilterOptions {
  const merged = resolveEffectiveRecord(context);
  return {
    include: parseStringArray(merged, "include"),
    exclude: parseStringArray(merged, "exclude"),
  };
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
  const filter = resolveFilterConfig(context);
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
  const filter = resolveFilterConfig(context);
  return {
    ...filter,
    testDir: resolveTestDir(merged),
    sourceDir: resolveSourceDir(merged),
    e2eDir: resolveE2EDir(merged),
  };
}
