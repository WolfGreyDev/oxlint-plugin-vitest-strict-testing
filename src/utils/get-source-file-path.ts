import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import type { FileFilterOptions } from "./file-matcher.js";

export type SourcePathOptions = FileFilterOptions & {
  readonly testDir?: string | null;
  readonly sourceDir?: string | null;
  readonly e2eDir?: string | null;
};

type CandidateTarget = {
  readonly sourceDir: string;
  readonly targetFilename: string;
};

const DEFAULT_TEST_DIR = "tests";
const DEFAULT_SOURCE_DIR = "src";

function resolveTestsMarker(normalized: string, testDir: string): string | null {
  const prefix = `${testDir}/`;
  const slash = `/${testDir}/`;
  if (normalized.startsWith(prefix)) {
    return prefix;
  }
  if (normalized.includes(slash)) {
    return slash;
  }
  return null;
}

function buildCleanFilename(parsed: path.ParsedPath): string {
  const cleanBase = parsed.name.replace(/\.(test|spec)$/, "");
  return `${cleanBase}${parsed.ext}`;
}

function findExistingCandidate(
  basePrefix: string,
  dirName: string,
  target: CandidateTarget,
): string {
  const directCandidate = path.resolve(basePrefix, dirName, target.targetFilename);
  if (fs.existsSync(directCandidate)) {
    return directCandidate;
  }
  const sourceCandidate = path.resolve(
    basePrefix,
    target.sourceDir,
    dirName,
    target.targetFilename,
  );
  if (fs.existsSync(sourceCandidate)) {
    return sourceCandidate;
  }
  return directCandidate;
}

function resolveMappedSourcePath(
  normalized: string,
  marker: string,
  target: CandidateTarget,
): string {
  const testsIndex = normalized.indexOf(marker);
  const prefix = normalized.slice(0, testsIndex) || process.cwd();
  const relativeFromTests = normalized.slice(testsIndex + marker.length);
  const dirName = path.dirname(relativeFromTests);
  return findExistingCandidate(prefix, dirName, target);
}

function getTestDir(options?: SourcePathOptions | null): string {
  if (options && typeof options.testDir === "string") {
    return options.testDir;
  }
  return DEFAULT_TEST_DIR;
}

function getSourceDir(options?: SourcePathOptions | null): string {
  if (options && typeof options.sourceDir === "string") {
    return options.sourceDir;
  }
  return DEFAULT_SOURCE_DIR;
}

type ParsedTargetFile = {
  readonly normalized: string;
  readonly parsedDir: string;
  readonly targetFilename: string;
};

function parseTargetFile(testFilePath: string): ParsedTargetFile {
  const normalized = testFilePath.replaceAll("\\", "/");
  const parsed = path.parse(normalized);
  const targetFilename = buildCleanFilename(parsed);
  return { normalized, parsedDir: parsed.dir, targetFilename };
}

export function getSourceFilePath(
  testFilePath: string,
  options?: SourcePathOptions | null,
): string {
  const { normalized, parsedDir, targetFilename } = parseTargetFile(testFilePath);

  if (options?.testDir === null) {
    return path.join(parsedDir, targetFilename);
  }

  const marker = resolveTestsMarker(normalized, getTestDir(options));
  if (marker === null) {
    return path.join(parsedDir, targetFilename);
  }

  return resolveMappedSourcePath(normalized, marker, {
    sourceDir: getSourceDir(options),
    targetFilename,
  });
}
