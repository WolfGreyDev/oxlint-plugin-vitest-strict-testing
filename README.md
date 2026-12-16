# @wolfgreydev/oxlint-plugin-vitest-strict-testing

[![npm version](https://img.shields.io/npm/v/@wolfgreydev/oxlint-plugin-vitest-strict-testing.svg?style=flat-square)](https://www.npmjs.com/package/@wolfgreydev/oxlint-plugin-vitest-strict-testing)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](./LICENSE)
[![Oxlint Plugin](https://img.shields.io/badge/Oxlint-JS%20Plugin-orange?style=flat-square)](https://oxc.rs/)
[![Coverage: 100%](https://img.shields.io/badge/Coverage-100%25-brightgreen?style=flat-square)](https://github.com/wolfgreydev/oxlint-plugin-vitest-strict-testing)
[![Pure ESM](https://img.shields.io/badge/ESM-Pure-blue?style=flat-square)](https://nodejs.org/api/esm.html)

A high-performance [Oxlint](https://oxc.rs/) JavaScript/TypeScript plugin enforcing strict Vitest testing architecture, deterministic module isolation (`isolate: false`), and 1:1 parity between source modules and test suites.

> [!WARNING]
> **Extremely Opinionated: Not Designed for Everyone**
>
> This plugin enforces a strict, zero-drift testing philosophy. It intentionally restricts freedom in favor of deterministic speed, strict module boundaries, and architectural predictability:
>
> - **1:1 File Parity:** Every non-barrel source module **must** have a corresponding test file.
> - **Exhaustive Unit Coverage:** Every function, class, or exported unit in source **must** have a dedicated `describe("<functionName>")` suite.
> - **Zero Cache Poisoning:** Calling `vi.mock()` on internal application code is **strictly forbidden**.
> - **Centralized Teardown:** Local mock teardowns (`vi.restoreAllMocks()`) in test files are **forbidden**; teardowns must be centralized globally.
>
> If your project prefers ad-hoc testing styles, loose file mapping, or mocks internal application helpers with `vi.mock()`, **this plugin is not for you and will get in your way**.
>
> However, if you demand **10x faster concurrent Vitest runs with `isolate: false`**, zero cross-test pollution, and compiler-level guarantees that no code is ever left untested, this plugin was purpose-built for you.

---

## Table of Contents

- [An Opinionated Philosophy](#an-opinionated-philosophy)
- [Why This Plugin?](#why-this-plugin)
- [Features](#features)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Critical Oxlint Configuration Note](#critical-oxlint-configuration-note)
- [Global Settings Reference](#global-settings-reference)
- [End-to-End (E2E) Test Support](#end-to-end-e2e-test-support)
- [Rules Reference](#rules-reference)
  - [Architecture & File Parity](#architecture--file-parity)
    - [`require-test-file`](#require-test-file)
    - [`require-source-file`](#require-source-file)
    - [`require-root-describe-match-file`](#require-root-describe-match-file)
    - [`no-root-level-tests`](#no-root-level-tests)
  - [Unit Verification](#unit-verification)
    - [`require-describe-per-function`](#require-describe-per-function)
    - [`require-function-for-describe`](#require-function-for-describe)
    - [`no-empty-describe`](#no-empty-describe)
  - [Vitest Isolation & Mock Hygiene](#vitest-isolation--mock-hygiene)
    - [`no-internal-vi-mock`](#no-internal-vi-mock)
    - [`global-mock-cleanup`](#global-mock-cleanup)
  - [Framework Extensions](#framework-extensions)
    - [`require-gelly-source-file`](#require-gelly-source-file)
- [Vitest `isolate: false` Best Practices Guide](#vitest-isolate-false-best-practices-guide)
- [Development & Verification](#development--verification)
- [License](#license)

---

## An Opinionated Philosophy

Most testing plugins focus on superficial formatting: naming conventions, callback style, or assertion matcher preferences.

**This plugin governs architecture.**

It operates on the conviction that:

1. **Tests must mirror reality:** A test file should never exist without a source module, and a source module should never exist without a test file.
2. **Speed should not compromise safety:** You shouldn't have to choose between a 2-second test run with flaky leaks (`isolate: false`) and a 20-second test run with process isolation (`isolate: true`). By eliminating mutable module mocking at lint time, your tests can run concurrent and unisolated without any state collision.
3. **Refactoring should be fearless:** When every function maps 1:1 to a named `describe()` suite, deleting or renaming a function immediately surfaces compile/lint errors in your test suites before you even run Vitest.

If this aligns with your engineering standards, read on.

---

## Why This Plugin?

Running Vitest with module isolation enabled (`isolate: true`) guarantees a clean sandbox for every test file, but introduces severe CPU and memory overhead—often slowing down large test suites by **5x to 10x**.

Disabling isolation (`isolate: false`) delivers near-instantaneous test runs, but opens the door to:

1. **ESM Cache Poisoning:** A single `vi.mock("../utils/helper")` poisons the shared Node.js ESM module cache, leaking mocks into completely unrelated test suites running in the same worker thread.
2. **State Leakage & Flaky Teardowns:** Ad-hoc mock resets sprinkled across individual test files collide with concurrent test runs.
3. **Orphan Tests & Untested Code:** Codebases drift when developers delete or rename source modules without updating test suites, or write monolithic tests that obscure which units are actually tested.

**`@wolfgreydev/oxlint-plugin-vitest-strict-testing` solves this at lint time.** It turns your linter into an architectural firewall that statically prevents ESM module poisoning, enforces strict 1:1 file parity, and mandates structured test suites.

---

## Features

- **Strict 1:1 Module Parity:** Guarantees every source file has a corresponding test file and every test file mirrors a real source module.
- **Hierarchical Test Architecture:** Requires root `describe()` blocks to match source file names and ensures every function or class has a dedicated describe suite.
- **Safe Vitest Mock Isolation:** Forbids mocking internal application modules with `vi.mock()` to eliminate shared ESM module cache poisoning under `isolate: false`.
- **Centralized Teardown:** Disallows ad-hoc mock resets (`vi.restoreAllMocks()`, `vi.clearAllMocks()`, etc.) in individual test files, enforcing centralized teardown in global setup files.
- **First-Class E2E Test Support:** Automatically exempts integration and E2E test directories from unit-mapping constraints while keeping hygiene and isolation rules strictly active.
- **Pure ESM & High Performance:** Packaged as pure ESM (`.mjs`) designed for lightning-fast execution within Oxlint.

---

## Installation

```bash
# pnpm
pnpm add -D @wolfgreydev/oxlint-plugin-vitest-strict-testing

# npm
npm install -D @wolfgreydev/oxlint-plugin-vitest-strict-testing

# yarn
yarn add -D @wolfgreydev/oxlint-plugin-vitest-strict-testing
```

---

## Quick Start

Register the plugin in your `.oxlintrc.json` and enable its rules under the `vitest-strict-testing/` prefix:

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

---

## Critical Oxlint Configuration Note

> [!WARNING]
> **Settings Must Be Declared in Root Configuration File**
>
> In Oxlint's configuration engine:
>
> - Configurations referenced in `"extends"` merge `"rules"`, `"plugins"`, and `"jsPlugins"`.
> - **Oxlint does NOT merge the `"settings"` block from extended files.**
>
> If you maintain modular configs inside a subdirectory (e.g. `.oxlint/jsPlugins/my-plugin.json`), any `"settings"` placed in that extended file will **not** be seen by custom plugins.
>
> **Mandate:** Always declare `"settings": { "vitest-strict-testing": { ... } }` directly in your root configuration file (`.oxlintrc.json` or `oxlint.config.ts`).

---

## Global Settings Reference

Configure plugin-wide defaults under `settings["vitest-strict-testing"]`:

| Setting      | Type             | Default                 | Description                                                                                            |
| :----------- | :--------------- | :---------------------- | :----------------------------------------------------------------------------------------------------- |
| `sourceDir`  | `string`         | `"src"`                 | Root directory for application source files.                                                           |
| `testDir`    | `string \| null` | `"tests/src"`           | Root directory for test files. Set to `null` for co-located test files.                                |
| `e2eDir`     | `string \| null` | `undefined`             | Dedicated directory for E2E tests (e.g. `"tests/e2e"`). Bypasses unit mapping while enforcing hygiene. |
| `include`    | `string[]`       | `["${sourceDir}/**/*"]` | Glob patterns of files to evaluate.                                                                    |
| `exclude`    | `string[]`       | `[]`                    | Glob patterns of files to ignore (e.g. barrels, declarations).                                         |
| `testSuffix` | `string`         | `".test"`               | Suffix applied to test files (e.g. `".test"` or `".spec"`).                                            |

### Directory Structure Patterns

#### Pattern A: Mirrored Test Directory (Default)

```
src/services/auth.ts        <--->   tests/src/services/auth.test.ts
src/utils/math.ts           <--->   tests/src/utils/math.test.ts
```

Configured via:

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

#### Pattern B: Co-located Tests

```
src/services/auth.ts        <--->   src/services/auth.test.ts
src/utils/math.ts           <--->   src/utils/math.test.ts
```

Configured via:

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

---

## End-to-End (E2E) Test Support

Projects with dedicated integration, system, or E2E tests can opt in via `e2eDir` in `settings["vitest-strict-testing"]`:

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

### Rule Enforcement Matrix for E2E Test Files

| Rule                               | Unit Tests (`testDir`) | E2E Tests (`e2eDir`) | Rationale                                                              |
| :--------------------------------- | :--------------------: | :------------------: | :--------------------------------------------------------------------- |
| `require-source-file`              |      **Enforced**      |     **Skipped**      | E2E tests verify workflows, not 1:1 source modules.                    |
| `require-root-describe-match-file` |      **Enforced**      |     **Skipped**      | E2E suites use workflow titles (e.g. `"CLI End-to-End Verification"`). |
| `require-describe-per-function`    |      **Enforced**      |     **Skipped**      | E2E tests target scenarios, not isolated internal functions.           |
| `require-function-for-describe`    |      **Enforced**      |     **Skipped**      | Describe blocks describe features, not source symbols.                 |
| `no-root-level-tests`              |      **Enforced**      |     **Skipped**      | E2E files may run linear setup and top-level scenario steps.           |
| `no-empty-describe`                |      **Enforced**      |     **Enforced**     | Empty suites are bugs across all test tiers.                           |
| `no-internal-vi-mock`              |      **Enforced**      |     **Enforced**     | Prevents ESM module cache poisoning in all tests.                      |
| `global-mock-cleanup`              |      **Enforced**      |     **Enforced**     | Teardown must remain centralized globally.                             |

---

## Rules Reference

### Architecture & File Parity

#### `require-test-file`

Enforces that every source file in `sourceDir` has a corresponding test file in `testDir`.

❌ **Incorrect:**

```
src/services/payment.ts (exists on disk)
tests/src/services/payment.test.ts (missing!)
```

✅ **Correct:**

```
src/services/payment.ts
tests/src/services/payment.test.ts
```

---

#### `require-source-file`

Enforces that every unit test file in `testDir` maps directly to an existing source module in `sourceDir`. Prevents orphan test files after refactors or deletions.

❌ **Incorrect:**

```
tests/src/services/old-deleted-service.test.ts (source file does not exist!)
```

✅ **Correct:**

```
src/services/auth.ts (exists)
tests/src/services/auth.test.ts
```

---

#### `require-root-describe-match-file`

Requires the outermost `describe()` block in a test file to exactly match the base name of the source module.

❌ **Incorrect:**

```typescript
// tests/src/services/payment.test.ts
describe("PaymentProcessorService", () => {
  // ...
});
```

✅ **Correct:**

```typescript
// tests/src/services/payment.test.ts
describe("payment", () => {
  // ...
});
```

---

#### `no-root-level-tests`

Disallows placing `test()` or `it()` calls directly inside the root `describe()` without a unit wrapper. Ensures all tests belong to a targeted function or unit.

❌ **Incorrect:**

```typescript
// tests/src/services/payment.test.ts
describe("payment", () => {
  test("processes refunds", () => {}); // ❌ Direct child of root describe!
});
```

✅ **Correct:**

```typescript
// tests/src/services/payment.test.ts
describe("payment", () => {
  describe("processRefund", () => {
    test("processes refunds", () => {}); // ✅ Wrapped in unit describe block
  });
});
```

---

### Unit Verification

#### `require-describe-per-function`

Enforces that every declared function, class, or exported variable in a source file has a dedicated `describe("<name>")` block in its corresponding test file.

❌ **Incorrect:**

```typescript
// src/services/user.ts
export function registerUser() {}
export function deleteUser() {}

// tests/src/services/user.test.ts
describe("user", () => {
  describe("registerUser", () => {
    test("registers user", () => {});
  });
  // ❌ Missing describe("deleteUser") suite!
});
```

✅ **Correct:**

```typescript
// tests/src/services/user.test.ts
describe("user", () => {
  describe("registerUser", () => {
    test("registers user", () => {});
  });

  describe("deleteUser", () => {
    test("deletes user", () => {});
  });
});
```

**Options:**

- `checkExports` (`boolean`, default: `true`): Verify exported declarations.
- `checkExportedVariables` (`boolean`, default: `false`): Verify exported constants.
- `checkInternalFunctions` (`boolean`, default: `true`): Verify unexported internal helper functions.
- `checkInternalVariables` (`boolean`, default: `true`): Verify unexported arrow functions and function expressions.
- `depth` (`number`, default: `1`): Expected nesting depth (1 = inside root describe, 0 = top-level).

---

#### `require-function-for-describe`

Disallows orphan `describe()` blocks at the unit nesting level that do not correspond to any real function, class, or symbol in the source file. Prevents arbitrary test suite names that mask missing test coverage.

❌ **Incorrect:**

```typescript
// src/services/user.ts (only exports registerUser)
export function registerUser() {}

// tests/src/services/user.test.ts
describe("user", () => {
  describe("arbitraryScenarioName", () => {
    // ❌ Does not exist in user.ts!
    test("works", () => {});
  });
});
```

✅ **Correct:**

```typescript
// tests/src/services/user.test.ts
describe("user", () => {
  describe("registerUser", () => {
    describe("when email is invalid", () => {
      // ✅ Sub-scenarios nested inside function suite
      test("rejects request", () => {});
    });
  });
});
```

---

#### `no-empty-describe`

Disallows empty `describe()` blocks that contain no active tests or assertions.

❌ **Incorrect:**

```typescript
describe("auth", () => {
  describe("login", () => {
    // ❌ Empty suite with no tests!
  });
});
```

✅ **Correct:**

```typescript
describe("auth", () => {
  describe("login", () => {
    test("authenticates valid credentials", () => {
      expect(login("user", "pass")).toBe(true);
    });
  });
});
```

---

### Vitest Isolation & Mock Hygiene

#### `no-internal-vi-mock`

Disallows calling `vi.mock()` on internal application files or workspace path aliases (e.g. `vi.mock("../services/auth")`, `vi.mock("@/utils/math")`).

**Why this matters:** When running Vitest with `isolate: false`, `vi.mock()` on internal modules permanently replaces the module in Node's shared ESM cache. Any subsequent test file importing that module will receive the mocked instance instead of the real code, causing catastrophic cross-test pollution and false test results.

To mock internal utilities safely, use surgical in-file spies (`vi.spyOn(Module, "method")`).

❌ **Incorrect:**

```typescript
import { vi } from "vitest";

// ❌ Poisons the shared ESM cache for all tests in this worker!
vi.mock("../services/logger.js");
vi.mock("@/utils/database.js");
```

✅ **Correct:**

```typescript
import { test, vi, expect } from "vitest";
import * as Logger from "../services/logger.js";

test("logs event", () => {
  // ✅ Surgical spy restored automatically by setup.ts
  const logSpy = vi.spyOn(Logger, "log").mockImplementation(() => {});
  // ...
  expect(logSpy).toHaveBeenCalled();
});
```

**Options:**

- `internalPrefixes` (`string[]`, default: `["@/", "~/", "#", "src/"]`): Path aliases to treat as internal application modules.

---

#### `global-mock-cleanup`

Disallows manual mock cleanup calls (`vi.restoreAllMocks()`, `vi.clearAllMocks()`, `vi.resetAllMocks()`, `vi.unstubAllGlobals()`, `vi.unstubAllEnvs()`) inside individual test files.

**Why this matters:** In concurrent or non-isolated test environments, ad-hoc cleanup calls within test files trigger race conditions and redundant teardowns. Cleanup should be centralized in your global test setup file (`tests/setup.ts`).

❌ **Incorrect:**

```typescript
// tests/src/services/auth.test.ts
import { afterEach, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks(); // ❌ Redundant and creates teardown race conditions!
});
```

✅ **Correct:**

```typescript
// tests/setup.ts (Centralized setup entrypoint)
import { afterEach, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
```

---

### Framework Extensions

#### `require-gelly-source-file`

Ensures that Gelly database filter/query test files (e.g. `sampleFilter.test.ts`) have a corresponding `.gelly` source file (e.g. `sampleFilter.gelly`).

---

## Vitest `isolate: false` Best Practices Guide

To maximize performance while guaranteeing zero test pollution, use this recommended Vitest architecture:

### 1. Configure Vitest (`vitest.config.ts`)

```typescript
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    isolate: false, // ⚡️ Blazing fast execution
    setupFiles: ["./tests/setup.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json"],
      thresholds: {
        100: true, // Enforce 100% coverage across statements, branches, functions, and lines
      },
    },
  },
});
```

### 2. Centralize Teardown (`tests/setup.ts`)

```typescript
import { afterEach, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
```

### 3. Mocking Taxonomy (Decision Tree)

| Mock Scope                                                                    | Storage Location                    | Registration Location          | Teardown Pattern                    |
| :---------------------------------------------------------------------------- | :---------------------------------- | :----------------------------- | :---------------------------------- |
| **Tier 1: Global System Boundaries**<br>(Node APIs, global SDKs, network)     | `tests/mocks/<module>.ts`           | `tests/setup.ts`               | `beforeEach` reset in `setup.ts`    |
| **Tier 2: Shared Feature Boundaries**<br>(Feature hooks, third-party plugins) | `tests/<feature>/mocks/<module>.ts` | Top of specific `*.test.ts`    | `beforeEach` reset in test file     |
| **Tier 3: In-File Application Helpers**<br>(Internal utils, business logic)   | None (inline)                       | Inside `describe()` / `test()` | `vi.spyOn()` restored automatically |

---

## Development & Verification

```bash
# Install dependencies
pnpm install

# Build pure ESM bundle
pnpm build

# Typecheck with TypeScript strict mode
pnpm typecheck

# Run full test suite with 100% coverage enforcement
pnpm test -- --coverage

# Run self-linter with Oxlint
pnpm lint

# Format code with Oxfmt
pnpm format
```

---

## License

[MIT](./LICENSE) © [Wolfgrey Dev](https://github.com/wolfgreydev)
