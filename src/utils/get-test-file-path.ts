import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import type { FileFilterOptions } from "./file-matcher.js";

export type TestPathOptions = FileFilterOptions & {
  readonly testDir?: string | null;
  readonly sourceDir?: string | null;
  readonly e2eDir?: string | null;
  readonly testSuffix?: string;
};

type ResolvedConfig = {
  readonly testDir: string;
  readonly sourceDir: string;
  readonly targetFilename: string;
};

const DEFAULT_TEST_DIR = "tests";
const DEFAULT_SOURCE_DIR = "src";
const DEFAULT_TEST_SUFFIX = ".test";

function buildTargetFilename(name: string, extension: string, suffix?: string): string {
  const resolvedSuffix = suffix ?? DEFAULT_TEST_SUFFIX;
  return `${name}${resolvedSuffix}${extension}`;
}

function checkParentFlatCandidate(
  basePrefix: string,
  relativeDirectory: string,
  config: ResolvedConfig,
): string | null {
  const flatCandidate = path.resolve(
    basePrefix,
    config.testDir,
    path.dirname(relativeDirectory),
    config.targetFilename,
  );
  if (fs.existsSync(flatCandidate)) {
    return flatCandidate;
  }
  return null;
}

function resolveMirroredOrFlat(
  basePrefix: string,
  relativeDirectory: string,
  config: ResolvedConfig,
): string {
  const direct = path.resolve(basePrefix, config.testDir, relativeDirectory, config.targetFilename);
  if (fs.existsSync(direct)) {
    return direct;
  }
  const parentFlat = checkParentFlatCandidate(basePrefix, relativeDirectory, config);
  if (parentFlat !== null) {
    return parentFlat;
  }
  return direct;
}

function resolveFromSourceDir(
  normalized: string,
  sourceMarker: string,
  config: ResolvedConfig,
): string {
  const index = normalized.indexOf(sourceMarker);
  const prefix = normalized.slice(0, index) || process.cwd();
  const relativeFromSource = normalized.slice(index + sourceMarker.length);
  const relativeDirectory = path.dirname(relativeFromSource);
  return resolveMirroredOrFlat(prefix, relativeDirectory, config);
}

function resolveOptionString(value: string | null | undefined, defaultValue: string): string {
  if (typeof value === "string") {
    return value;
  }
  return defaultValue;
}

function createResolvedConfig(
  parsed: path.ParsedPath,
  options?: TestPathOptions | null,
): ResolvedConfig {
  const targetFilename = buildTargetFilename(parsed.name, parsed.ext, options?.testSuffix);
  return {
    testDir: resolveOptionString(options?.testDir, DEFAULT_TEST_DIR),
    sourceDir: resolveOptionString(options?.sourceDir, DEFAULT_SOURCE_DIR),
    targetFilename,
  };
}

function resolveSourceMarker(normalized: string, sourceDir: string): string | null {
  const prefix = `${sourceDir}/`;
  const slash = `/${sourceDir}/`;
  if (normalized.startsWith(prefix)) {
    return prefix;
  }
  if (normalized.includes(slash)) {
    return slash;
  }
  return null;
}

function selectTestPath(normalized: string, parsedDir: string, config: ResolvedConfig): string {
  const sourceMarker = resolveSourceMarker(normalized, config.sourceDir);
  if (sourceMarker !== null) {
    return resolveFromSourceDir(normalized, sourceMarker, config);
  }
  return path.join(parsedDir, config.targetFilename);
}

export function getTestFilePath(sourceFilePath: string, options?: TestPathOptions | null): string {
  const normalized = sourceFilePath.replaceAll("\\", "/");
  const parsed = path.parse(normalized);
  if (options?.testDir === null) {
    const targetFilename = buildTargetFilename(parsed.name, parsed.ext, options?.testSuffix);
    return path.join(parsed.dir, targetFilename);
  }
  const config = createResolvedConfig(parsed, options);
  return selectTestPath(normalized, parsed.dir, config);
}
