import process from "node:process";

import { RuleTester } from "oxlint/plugins-dev";
import { describe } from "vitest";

import { noInternalViMockRule } from "../../../../src/rules/no-internal-vi-mock/index.js";

describe("no-internal-vi-mock", () => {
  describe("noInternalViMockRule", () => {
    const tester = new RuleTester({
      cwd: process.cwd(),
      languageOptions: {
        parserOptions: {
          lang: "ts",
        },
      },
    });

    tester.run("no-internal-vi-mock", noInternalViMockRule, {
      valid: [
        { code: "vi.mock('axios', () => ({}));", filename: "tests/example.test.ts" },
        { code: "vi.mock('react', () => ({}));", filename: "tests/example.spec.ts" },
        { code: "vi.mock('node:fs', () => ({}));", filename: "tests/example.test.tsx" },
        { code: "vi.mock(import('axios'), () => ({}));", filename: "tests/example.test.ts" },
        { code: "vi.doMock('stripe', () => ({}));", filename: "tests/example.test.ts" },
        { code: "vi.doMock(import('axios'), () => ({}));", filename: "tests/example.test.ts" },
        { code: "vi.importMock('node:fs');", filename: "tests/example.test.ts" },
        { code: "vi.spyOn(TokenService, 'verify');", filename: "tests/example.test.ts" },
        { code: "vi.fn();", filename: "tests/example.test.ts" },
        { code: "other.mock('./local', () => ({}));", filename: "tests/example.test.ts" },
        { code: "mock('./local', () => ({}));", filename: "tests/example.test.ts" },
        { code: "vi.mock();", filename: "tests/example.test.ts" },
        { code: "vi.mock(dynamicVariable, () => ({}));", filename: "tests/example.test.ts" },
        { code: "vi.mock(123, () => ({}));", filename: "tests/example.test.ts" },
        { code: "vi.mock('#shared/services', () => ({}));", filename: "src/helper.ts" },
        { code: "vi.mock('./local-helper', () => ({}));", filename: "tests/setup.ts" },
        { code: "vi.mock('@/components/Modal', () => ({}));", filename: "src/services/foo.ts" },
        {
          code: "vi.mock('./local-helper', () => ({}));",
          filename: "tests/example.test.ts",
          settings: {
            "vitest-strict-testing": {
              exclude: ["tests/example.test.ts"],
            },
          },
        },
        { code: "vi.mock(`external-pkg`, () => ({}));", filename: "tests/example.test.ts" },
      ],
      invalid: [
        {
          code: "vi.mock('./local-helper', () => ({}));",
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.mock(import('./local-helper'), () => ({}));",
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.doMock('./local-helper', () => ({}));",
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.importMock('./local-helper');",
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi['mock']('./local', () => ({}));",
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi[`mock`]('./local', () => ({}));",
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi['doMock']('@/components/Modal', () => ({}));",
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.mock('settings-prefix/api', () => ({}));",
          filename: "tests/example.test.ts",
          settings: {
            "vitest-strict-testing": {
              internalPrefixes: ["settings-prefix/"],
            },
          },
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.mock('../utils/parsers', () => ({}));",
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.mock('@/components/Modal', () => ({}));",
          filename: "tests/example.spec.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.mock('~/utils/format', () => ({}));",
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.mock('#shared/services', () => ({}));",
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.mock('src/services/logger', () => ({}));",
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.mock('.', () => ({}));",
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.mock('..', () => ({}));",
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: String.raw`vi.mock('.\\win-helper', () => ({}));`,
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.mock('custom-prefix/models/token', () => ({}));",
          filename: "tests/example.test.ts",
          options: [{ internalPrefixes: ["custom-prefix/"] }],
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.mock('internal-pkg/components/card', () => ({}));",
          filename: "tests/example.test.tsx",
          options: [{ internalPrefixes: ["internal-pkg/"] }],
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.mock(`./relative-module`, () => ({}));",
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: `vi.mock(\`./relative-module/\${${["n", "a", "m", "e"].join("")}}\`, () => ({}));`,
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.mock(`@/shared/util`, () => ({}));",
          filename: "tests/example.test.ts",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.mock('./local-helper', () => ({}));",
          filename: "tests/example.test.cjs",
          errors: [{ messageId: "noInternalViMock" }],
        },
        {
          code: "vi.mock('./local-helper', () => ({}));",
          filename: "tests/example.test.cts",
          errors: [{ messageId: "noInternalViMock" }],
        },
      ],
    });
  });
});
