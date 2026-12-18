import { describe, expect, test } from "vitest";

import type { NoInternalViMockOptions } from "../../../../src/rules/no-internal-vi-mock/types.js";

describe("types", () => {
  describe("NoInternalViMockOptions", () => {
    test("defines type shape for internalPrefixes and filter options", () => {
      const options: NoInternalViMockOptions = {
        internalPrefixes: ["custom-prefix/"],
        include: ["**/*.test.ts"],
        exclude: ["node_modules/**"],
      };
      expect(options.internalPrefixes).toStrictEqual(["custom-prefix/"]);
      expect(options.include).toStrictEqual(["**/*.test.ts"]);
      expect(options.exclude).toStrictEqual(["node_modules/**"]);
    });
  });
});
