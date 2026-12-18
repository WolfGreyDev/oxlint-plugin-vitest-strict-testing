import path from "node:path";
import process from "node:process";

import { isRecord, parseStringArray } from "./type-guards.js";

export type FileFilterOptions = {
  readonly include?: readonly string[];
  readonly exclude?: readonly string[];
};

const TEST_FILE_PATTERN = /\.(test|spec)\.([cm]?[jt]sx?)$/;
const globRegexCache = new Map<string, RegExp>();

export function isTestFile(filename: string): boolean {
  return TEST_FILE_PATTERN.test(filename);
}

function normalizeToRelative(filePath: string): string {
  const normalized = filePath.replaceAll("\\", "/");
  if (path.isAbsolute(normalized)) {
    return path.relative(process.cwd(), normalized).replaceAll("\\", "/");
  }
  return normalized.replace(/^\.\//, "");
}

function insertGlobPlaceholders(pattern: string): string {
  const clean = pattern.replaceAll("\\", "/").replace(/^\.\//, "");
  return clean
    .replace(/^\*\*\//, "__ROOT_GLOBSTAR__/")
    .replaceAll("/**/", "/__GLOBSTAR_SLASH__/")
    .replaceAll("**", "__GLOBSTAR__");
}

function expandGlobRegex(withPlaceholders: string): string {
  return withPlaceholders
    .replaceAll(/[.+^${}()|[\]\\]/g, String.raw`\$&`)
    .replaceAll("*", "[^/]*")
    .replaceAll("?", "[^/]")
    .replaceAll("__ROOT_GLOBSTAR__/", String.raw`(?:.*\/)?`)
    .replaceAll("/__GLOBSTAR_SLASH__/", "(?:/|/.*/)")
    .replaceAll("__GLOBSTAR__", ".*");
}

function globToRegex(pattern: string): RegExp {
  const cached = globRegexCache.get(pattern);
  if (cached) {
    return cached;
  }
  const placeholders = insertGlobPlaceholders(pattern);
  const escaped = expandGlobRegex(placeholders);
  const compiled = new RegExp(`^${escaped}$`);
  globRegexCache.set(pattern, compiled);
  return compiled;
}

function matchPattern(normalizedRelativePath: string, pattern: string): boolean {
  return globToRegex(pattern).test(normalizedRelativePath);
}

function isPathExcluded(normalizedRelative: string, exclude?: readonly string[]): boolean {
  if (!exclude || exclude.length === 0) {
    return false;
  }
  return exclude.some((pattern) => matchPattern(normalizedRelative, pattern));
}

function isPathIncluded(normalizedRelative: string, include?: readonly string[]): boolean {
  if (!include || include.length === 0) {
    return true;
  }
  return include.some((pattern) => matchPattern(normalizedRelative, pattern));
}

export function parseFilterOptions(rawOption: unknown): FileFilterOptions | null {
  if (!isRecord(rawOption)) {
    return null;
  }
  return {
    include: parseStringArray(rawOption, "include"),
    exclude: parseStringArray(rawOption, "exclude"),
  };
}

export function shouldProcessFile(filePath: string, options?: FileFilterOptions | null): boolean {
  if (!options) {
    return true;
  }
  const normalizedRelative = normalizeToRelative(filePath);
  if (isPathExcluded(normalizedRelative, options.exclude)) {
    return false;
  }
  return isPathIncluded(normalizedRelative, options.include);
}

export function isE2EFilePath(filePath: string, e2eDir?: string | null): boolean {
  if (!e2eDir) {
    return false;
  }
  const normalized = normalizeToRelative(filePath);
  return normalized.startsWith(`${e2eDir}/`) || normalized.includes(`/${e2eDir}/`);
}

function isBareRelative(importPath: string): boolean {
  return importPath === "." || importPath === "..";
}

function isPrefixedRelative(importPath: string): boolean {
  return (
    importPath.startsWith("./") ||
    importPath.startsWith("../") ||
    importPath.startsWith(".\\") ||
    importPath.startsWith("..\\")
  );
}

export function isRelativeImport(importPath: string): boolean {
  return isBareRelative(importPath) || isPrefixedRelative(importPath);
}

export function isInternalModule(importPath: string, internalPrefixes: readonly string[]): boolean {
  if (isRelativeImport(importPath)) {
    return true;
  }
  return internalPrefixes.some((prefix) => importPath.startsWith(prefix));
}
