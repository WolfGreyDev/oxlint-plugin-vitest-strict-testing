import path from "node:path";
import process from "node:process";

export type FileFilterOptions = {
  readonly include?: readonly string[];
  readonly exclude?: readonly string[];
};

function normalizeToRelative(filePath: string): string {
  const normalized = filePath.replaceAll("\\", "/");
  if (path.isAbsolute(normalized)) {
    return path.relative(process.cwd(), normalized).replaceAll("\\", "/");
  }
  return normalized.replace(/^\.\//, "");
}

function globToRegex(pattern: string): RegExp {
  const clean = pattern.replaceAll("\\", "/").replace(/^\.\//, "");
  const withPlaceholders = clean
    .replaceAll("/**/", "/__GLOBSTAR_SLASH__/")
    .replaceAll("**", "__GLOBSTAR__");
  const escaped = withPlaceholders
    .replaceAll(/[.+^${}()|[\]\\]/g, String.raw`\$&`)
    .replaceAll("*", "[^/]*")
    .replaceAll("?", "[^/]")
    .replaceAll("/__GLOBSTAR_SLASH__/", "(?:/|/.*/)")
    .replaceAll("__GLOBSTAR__", ".*");
  return new RegExp(`^${escaped}$`);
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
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
