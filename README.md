# @wolfgreydev/oxlint-plugin-vitest-strict-testing

[![npm version](https://img.shields.io/npm/v/@wolfgreydev/oxlint-plugin-vitest-strict-testing.svg?style=flat-square)](https://www.npmjs.com/package/@wolfgreydev/oxlint-plugin-vitest-strict-testing)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](./LICENSE)
[![Oxlint Plugin](https://img.shields.io/badge/Oxlint-JS%20Plugin-orange?style=flat-square)](https://oxc.rs/)
[![Coverage: 100%](https://img.shields.io/badge/Coverage-100%25-brightgreen?style=flat-square)](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing)
[![Pure ESM](https://img.shields.io/badge/ESM-Pure-blue?style=flat-square)](https://nodejs.org/api/esm.html)

An [Oxlint](https://oxc.rs/) plugin that enforces strict Vitest testing architecture, 1:1 parity between source modules and test suites, and safe module isolation when running Vitest with `isolate: false`.

## Overview

This plugin enforces an opinionated testing architecture centered on structural predictability and non-isolated test performance:

- **1:1 File Parity:** Every implementation module maps to a matching test file, and test files map to real source modules.
- **Hierarchical Test Suites:** Test suites mirror source functions and classes, with root describe blocks matching file names.
- **Safe Module Isolation:** Statically forbids calling `vi.mock()` on internal application code, preventing shared ECMAScript module (ESM) cache poisoning when running Vitest with `isolate: false`.
- **Centralized Teardown:** Forbids scattered manual mock cleanup inside individual test files and requires global teardown in your setup file.

### An Opinionated Approach

These rules enforce strict file mirroring and function-level describe suites. This style might not suit every team or codebase, especially projects that prefer ad-hoc test layouts, behavior-driven integration suites covering multiple modules, or internal function mocking via `vi.mock()`.

If your team wants consistent test structure and wants to run Vitest safely with `isolate: false` for faster execution, this plugin helps enforce those boundaries at lint time.

## Why Run With `isolate: false`?

By default, Vitest runs test files in isolated worker sandboxes (`isolate: true`). This isolation guarantees a clean environment for each test file, but it adds substantial process startup and memory overhead as test suites grow.

Disabling isolation (`isolate: false`) runs tests in shared worker threads, which runs much faster. However, running without isolation introduces two risks:

1. **ESM Cache Poisoning:** Calling `vi.mock()` on a relative path or internal workspace alias permanently replaces that module in Node's shared module cache, leaking the mock into unrelated test files running in the same worker.
2. **Teardown Collisions:** Ad-hoc mock resets scattered across individual test files can cause race conditions.

This plugin prevents these issues at lint time by enforcing surgical spies (`vi.spyOn`) for internal code and requiring mock teardowns to live in a centralized setup file.

## Installation

```bash
# pnpm
pnpm add -D @wolfgreydev/oxlint-plugin-vitest-strict-testing

# npm
npm install -D @wolfgreydev/oxlint-plugin-vitest-strict-testing

# yarn
yarn add -D @wolfgreydev/oxlint-plugin-vitest-strict-testing
```

## Quick Start

Register the plugin under `jsPlugins` and enable its rules under the `vitest-strict-testing/` prefix in `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "jsPlugins": ["@wolfgreydev/oxlint-plugin-vitest-strict-testing"],
  "settings": {
    "vitest-strict-testing": {
      "sourceDir": "src",
      "testDir": "tests/src",
      "e2eDir": "tests/e2e",
      "exclude": ["**/*.d.ts", "**/index.ts"]
    }
  },
  "rules": {
    "vitest-strict-testing/require-test-file": "error",
    "vitest-strict-testing/require-source-file": "error",
    "vitest-strict-testing/require-root-describe-match-file": "error",
    "vitest-strict-testing/require-describe-per-function": "error",
    "vitest-strict-testing/require-function-for-describe": "error",
    "vitest-strict-testing/no-root-level-tests": "error",
    "vitest-strict-testing/no-empty-describe": "error",
    "vitest-strict-testing/no-internal-vi-mock": "error",
    "vitest-strict-testing/global-mock-cleanup": "error"
  }
}
```

Or in `oxlint.config.ts`:

```typescript
import { defineConfig } from "oxlint";

export default defineConfig({
  jsPlugins: ["@wolfgreydev/oxlint-plugin-vitest-strict-testing"],
  settings: {
    "vitest-strict-testing": {
      sourceDir: "src",
      testDir: "tests/src",
      e2eDir: "tests/e2e",
      exclude: ["**/*.d.ts", "**/index.ts"],
    },
  },
  rules: {
    "vitest-strict-testing/require-test-file": "error",
    "vitest-strict-testing/require-source-file": "error",
    "vitest-strict-testing/require-root-describe-match-file": "error",
    "vitest-strict-testing/require-describe-per-function": "error",
    "vitest-strict-testing/require-function-for-describe": "error",
    "vitest-strict-testing/no-root-level-tests": "error",
    "vitest-strict-testing/no-empty-describe": "error",
    "vitest-strict-testing/no-internal-vi-mock": "error",
    "vitest-strict-testing/global-mock-cleanup": "error",
  },
});
```

### Important Oxlint Configuration Note

In Oxlint, extended configuration files merge `rules`, `plugins`, and `jsPlugins`. However, **Oxlint does not merge the `settings` block from extended configurations**.

If you split your configuration across multiple files, always declare your `settings["vitest-strict-testing"]` block directly in your root configuration file (`.oxlintrc.json` or `oxlint.config.ts`).

## Global Settings Reference

Configure plugin-wide options under `settings["vitest-strict-testing"]`:

| Setting      | Type             | Default                 | Description                                                              |
| :----------- | :--------------- | :---------------------- | :----------------------------------------------------------------------- |
| `sourceDir`  | `string`         | `"src"`                 | Root directory for application source files.                             |
| `testDir`    | `string \| null` | `"tests/src"`           | Root directory for test files. Set to `null` for co-located test files.  |
| `e2eDir`     | `string \| null` | `undefined`             | Dedicated directory for end-to-end tests. Bypasses unit mapping rules.   |
| `include`    | `string[]`       | `["${sourceDir}/**/*"]` | Glob patterns of files to evaluate.                                      |
| `exclude`    | `string[]`       | `[]`                    | Glob patterns of files to ignore (such as barrels or declaration files). |
| `testSuffix` | `string`         | `".test"`               | Suffix applied to test files (for example, `".test"` or `".spec"`).      |

### Directory Structure Patterns

#### Mirrored Test Directory (Default)

```text
src/services/auth.ts        <->   tests/src/services/auth.test.ts
src/utils/math.ts           <->   tests/src/utils/math.test.ts
```

Configured with:

```json
{
  "settings": {
    "vitest-strict-testing": {
      "sourceDir": "src",
      "testDir": "tests/src"
    }
  }
}
```

#### Co-located Tests

```text
src/services/auth.ts        <->   src/services/auth.test.ts
src/utils/math.ts           <->   src/utils/math.test.ts
```

Configured with:

```json
{
  "settings": {
    "vitest-strict-testing": {
      "sourceDir": "src",
      "testDir": null
    }
  }
}
```

## End-to-End (E2E) Test Support

Integration and end-to-end test suites verify workflows rather than individual source modules. You can designate an E2E directory via `e2eDir`:

```json
{
  "settings": {
    "vitest-strict-testing": {
      "sourceDir": "src",
      "testDir": "tests/src",
      "e2eDir": "tests/e2e"
    }
  }
}
```

Files located in `e2eDir` bypass unit mapping constraints while retaining isolation and hygiene checks:

| Rule                               | Unit Tests (`testDir`) | E2E Tests (`e2eDir`) | Rationale                                                             |
| :--------------------------------- | :--------------------: | :------------------: | :-------------------------------------------------------------------- |
| `require-source-file`              |        Enforced        |       Skipped        | E2E tests verify workflows, not 1:1 source modules.                   |
| `require-root-describe-match-file` |        Enforced        |       Skipped        | E2E suites use scenario titles (for example, `"User Checkout Flow"`). |
| `require-describe-per-function`    |        Enforced        |       Skipped        | E2E tests target workflows, not internal functions.                   |
| `require-function-for-describe`    |        Enforced        |       Skipped        | Describe blocks represent scenarios, not source symbols.              |
| `no-root-level-tests`              |        Enforced        |       Skipped        | E2E files often run linear steps at the suite level.                  |
| `no-empty-describe`                |        Enforced        |       Enforced       | Empty test suites are invalid in any test tier.                       |
| `no-internal-vi-mock`              |        Enforced        |       Enforced       | Prevents shared ESM cache poisoning in all tests.                     |
| `global-mock-cleanup`              |        Enforced        |       Enforced       | Teardown must remain centralized globally.                            |

## Rules

| Rule                                                                                 | Description                                                                | Options |
| :----------------------------------------------------------------------------------- | :------------------------------------------------------------------------- | :-----: |
| [`require-test-file`](docs/rules/require-test-file.md)                               | Requires every source file to have a matching test file                    |         |
| [`require-source-file`](docs/rules/require-source-file.md)                           | Requires every unit test file to map to an existing source module          |         |
| [`require-root-describe-match-file`](docs/rules/require-root-describe-match-file.md) | Requires the root `describe()` title to match the source file base name    |         |
| [`no-root-level-tests`](docs/rules/no-root-level-tests.md)                           | Forbids top-level `test()` or `it()` calls outside of unit describe blocks |         |
| [`require-describe-per-function`](docs/rules/require-describe-per-function.md)       | Requires a `describe()` suite for every function or class in source        |   Yes   |
| [`require-function-for-describe`](docs/rules/require-function-for-describe.md)       | Forbids unit describe blocks that do not match source symbols              |   Yes   |
| [`no-empty-describe`](docs/rules/no-empty-describe.md)                               | Forbids empty `describe()` blocks containing no tests                      |         |
| [`no-internal-vi-mock`](docs/rules/no-internal-vi-mock.md)                           | Forbids `vi.mock()` on internal code to prevent ESM cache poisoning        |   Yes   |
| [`global-mock-cleanup`](docs/rules/global-mock-cleanup.md)                           | Forbids manual mock cleanup in test files; enforces centralized teardown   |         |
| [`require-gelly-source-file`](docs/rules/require-gelly-source-file.md)               | Requires Gelly query test files to have a matching `.gelly` source file    |         |

### Rule Aliases

For backward compatibility with earlier configurations, the following aliases are supported:

- `vitest-strict-testing/require-describe-per-export` (alias for `require-describe-per-function`)
- `vitest-strict-testing/require-export-for-describe` (alias for `require-function-for-describe`)

## Recommended Vitest Setup

To run Vitest with `isolate: false` safely, use the following configuration:

### 1. `vitest.config.ts`

```typescript
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    isolate: false,
    setupFiles: ["./tests/setup.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json"],
    },
  },
});
```

### 2. `tests/setup.ts`

```typescript
import { afterEach, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
```

## Development & Verification

```bash
# Install dependencies
pnpm install

# Build ESM bundle
pnpm build

# Typecheck with TypeScript
pnpm typecheck

# Run tests with coverage
pnpm test -- --coverage

# Run linter
pnpm lint

# Format code
pnpm format
```

## License

[MIT](./LICENSE) © [Wolfgrey Dev](https://github.com/wolfgreydev)
