export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseStringArray(
  record: Record<string, unknown> | null | undefined,
  key: string,
): readonly string[] | undefined {
  if (!record || !Array.isArray(record[key])) {
    return undefined;
  }
  return record[key].filter((item): item is string => typeof item === "string");
}
