import type { FileFilterOptions } from "../../utils/index.js";

export type NoInternalViMockOptions = FileFilterOptions & {
  readonly internalPrefixes?: readonly string[];
};
