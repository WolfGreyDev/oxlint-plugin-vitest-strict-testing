# vitest-strict-testing/no-internal-vi-mock

Forbids mocking internal application modules with `vi.mock()`, `vi.doMock()`, or `vi.importMock()`.

## Rationale

When Vitest runs with `isolate: false`, all test files in a worker thread share Node's ECMAScript module (ESM) cache. Calling `vi.mock()`, `vi.doMock()`, or `vi.importMock()` on an internal application file (such as `../services/logger.ts` or `@/utils/database.ts`) permanently replaces that module in the shared cache. Unrelated test files executed subsequently in the same worker will import the mocked version instead of the real implementation, causing cross-test contamination and false test passes or failures.

To mock internal application helpers safely without polluting the shared module cache, use targeted spies with `vi.spyOn(Module, "method")`.

External third-party packages (such as `node:fs`, `axios`, or `@aws-sdk/client-s3`) can still be mocked with `vi.mock()`.

## Rule Details

This rule reports any `vi.mock()`, `vi.doMock()`, or `vi.importMock()` call where the imported specifier is a relative path (`./`, `../`, `.`, `..`), a dynamic import promise (`import("./...")`), or matches any configured internal prefix (such as `@/`, `~/`, `#`, or the project's configured `sourceDir`).

### Incorrect

```typescript
import { vi } from "vitest";

// Error: Relative path mocks poison the shared module cache under isolate: false
vi.mock("../services/logger.js");

// Error: Unhoisted mocks poison the shared module cache
vi.doMock("./local-helper.js");

// Error: Dynamic import promises poison the shared module cache
vi.mock(import("./service.js"));

// Error: Path alias mocks poison the shared module cache
vi.mock("@/utils/database.js");
```

### Correct

```typescript
import { expect, test, vi } from "vitest";
import * as Logger from "../services/logger.js";

test("records audit event", () => {
  // Use vi.spyOn on the namespace import instead
  const logSpy = vi.spyOn(Logger, "log").mockImplementation(() => {});

  // Test execution
  expect(logSpy).toHaveBeenCalled();
});
```

External packages remain permitted:

```typescript
import { vi } from "vitest";

// Allowed: Third-party or Node built-in module
vi.mock("node:fs");
vi.mock("stripe");
vi.mock(import("axios"));
```

## Options

This rule accepts an optional options object:

```json
{
  "rules": {
    "vitest-strict-testing/no-internal-vi-mock": [
      "error",
      {
        "internalPrefixes": ["@/", "~/", "#", "src/"]
      }
    ]
  }
}
```

| Option             | Type       | Default                             | Description                                                       |
| :----------------- | :--------- | :---------------------------------- | :---------------------------------------------------------------- |
| `internalPrefixes` | `string[]` | `["@/", "~/", "#", "<sourceDir>/"]` | List of path alias prefixes treated as internal application code. |
| `include`          | `string[]` | `[]`                                | Glob patterns of test files to check.                             |
| `exclude`          | `string[]` | `[]`                                | Glob patterns of test files to ignore.                            |

## When Not To Use It

If your Vitest test suite runs exclusively with `isolate: true`, module cache isolation is handled at the process level, and `vi.mock()` calls do not leak across files. However, keeping this rule enabled allows your test suite to safely switch to `isolate: false` for faster test execution at any time.
