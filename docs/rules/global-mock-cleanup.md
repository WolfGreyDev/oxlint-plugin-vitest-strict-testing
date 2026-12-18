# vitest-strict-testing/global-mock-cleanup

Forbids manual mock cleanup calls inside individual test files and requires centralized teardown.

## Rationale

When mock cleanup functions (such as `vi.restoreAllMocks()` or `vi.clearAllMocks()`) are placed inside individual test files, developers often duplicate them inconsistently or omit them, leading to state leaks. In concurrent test environments, scattered cleanup hooks can also trigger race conditions across suites.

Centralizing mock and environment teardown in your global test setup file (for example, `tests/setup.ts`) ensures that every test runs in a clean state without boilerplate in test files.

## Rule Details

This rule forbids invoking any of the following methods on `vi` inside test files:

- `vi.clearAllMocks()`
- `vi.clearAllTimers()`
- `vi.resetAllMocks()`
- `vi.restoreAllMocks()`
- `vi.unstubAllEnvs()`
- `vi.unstubAllGlobals()`
- `vi.useRealTimers()`

### Incorrect

```typescript
// tests/src/services/auth.test.ts
import { afterEach, vi } from "vitest";

afterEach(() => {
  // Error: Mock cleanup should be handled in your global test setup file
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});
```

### Correct

Remove the cleanup calls from individual test files and declare them once in your setup file (referenced via `setupFiles` in `vitest.config.ts`):

```typescript
// tests/setup.ts
import { afterEach, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
```

## When Not To Use It

If your project does not use a global Vitest `setupFiles` entry and relies on manual, per-file teardowns, you can disable this rule.
