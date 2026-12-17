const REEXPORT_ALL_REGEX = /export\s+\*\s+(?:as\s+([a-zA-Z0-9_]+)\s+)?from\s+['"]([^'"]+)['"]/g;
const REEXPORT_NAMED_REGEX = /export\s*\{([^}]+)\}\s*from/g;

export const RESERVED_KEYWORDS = new Set<string>([
  "if",
  "while",
  "for",
  "switch",
  "catch",
  "with",
  "return",
  "throw",
  "finally",
]);

const PENULTIMATE_OFFSET = 2;

function resolveIndexSegment(segments: readonly string[]): string {
  return segments.at(-PENULTIMATE_OFFSET) ?? "index";
}

function extractModuleNameFromSpecifier(specifier: string): string {
  const clean = specifier.replace(/\.[a-zA-Z0-9]+$/, "").replace(/\/+$/, "");
  const segments = clean.split("/").filter(Boolean);
  const last = segments.at(-1);
  if (!last || last === "index") {
    return resolveIndexSegment(segments);
  }
  return last;
}

function resolveWildcardName(alias: string | undefined, specifier: string): string {
  if (alias) {
    return alias;
  }
  return extractModuleNameFromSpecifier(specifier);
}

function addWildcardReexportMatch(match: RegExpExecArray, targets: Set<string>): void {
  const name = resolveWildcardName(match[1], match[2]);
  if (name && !RESERVED_KEYWORDS.has(name)) {
    targets.add(name);
  }
}

function collectWildcardReexports(sourceCode: string, targets: Set<string>): boolean {
  const regularExpression = new RegExp(REEXPORT_ALL_REGEX.source, REEXPORT_ALL_REGEX.flags);
  let match = regularExpression.exec(sourceCode);
  let found = false;
  while (match !== null) {
    found = true;
    addWildcardReexportMatch(match, targets);
    match = regularExpression.exec(sourceCode);
  }
  return found;
}

function extractSymbolName(raw: string): string {
  const asParts = raw.trim().split(/\s+as\s+/);
  const name = asParts[1] ?? asParts[0];
  return name.trim();
}

function addNamedSymbol(symbolText: string, targets: Set<string>): void {
  const name = extractSymbolName(symbolText);
  if (name && !RESERVED_KEYWORDS.has(name)) {
    targets.add(name);
  }
}

function collectNamedClauseSymbols(clause: string, targets: Set<string>): void {
  const parts = clause.split(",");
  for (const part of parts) {
    addNamedSymbol(part, targets);
  }
}

function collectNamedReexports(sourceCode: string, targets: Set<string>): boolean {
  const regularExpression = new RegExp(REEXPORT_NAMED_REGEX.source, REEXPORT_NAMED_REGEX.flags);
  let match = regularExpression.exec(sourceCode);
  let found = false;
  while (match !== null) {
    found = true;
    collectNamedClauseSymbols(match[1], targets);
    match = regularExpression.exec(sourceCode);
  }
  return found;
}

export function collectReexports(sourceCode: string, targets: Set<string>): void {
  const hasWildcard = collectWildcardReexports(sourceCode, targets);
  const hasNamed = collectNamedReexports(sourceCode, targets);
  if (hasWildcard || hasNamed) {
    targets.add("exports");
  }
}
