# vitest-strict-testing/require-function-for-describe

Forbids unit-level `describe()` blocks that do not correspond to an existing function or export in the source file.

> **Alias:** `vitest-strict-testing/require-export-for-describe` is an alias for this rule.

## Rationale

When developers introduce arbitrary describe suite names at the unit level, it becomes unclear which function is being tested. This rule ensures that top-level unit suites correspond to actual symbols in the implementation file. Sub-scenarios and conditions can still be nested inside the function suite.

## Rule Details

This rule inspects unit-level `describe()` blocks in your test file and confirms that each block matches a function, class, or variable declared in the source file.

### Incorrect

```typescript
// src/services/user.ts
export function registerUser() {}

// tests/src/services/user.test.ts
describe("user", () => {
  // Error: "customScenario" does not exist in user.ts
  describe("customScenario", () => {
    test("handles registration", () => {});
  });
});
```

### Correct

```typescript
// src/services/user.ts
export function registerUser() {}

// tests/src/services/user.test.ts
describe("user", () => {
  describe("registerUser", () => {
    // Nested scenario blocks inside the function block are permitted:
    describe("when email already exists", () => {
      test("returns conflict error", () => {});
    });
  });
});
```

## End-to-End Test Exemption

Files located in `e2eDir` are exempted from this rule because end-to-end tests structure their describe blocks around user stories and end-to-end workflows rather than source function names.

## Options

This rule accepts an optional options object in your rule configuration:

```json
{
  "rules": {
    "vitest-strict-testing/require-function-for-describe": [
      "error",
      {
        "checkExports": true,
        "checkInternalFunctions": true,
        "checkInternalVariables": true,
        "checkReexports": true,
        "depth": 1
      }
    ]
  }
}
```

| Option                   | Type      | Default | Description                                                                              |
| :----------------------- | :-------- | :------ | :--------------------------------------------------------------------------------------- |
| `checkExports`           | `boolean` | `true`  | Validates describe blocks against exported functions and classes.                        |
| `checkInternalFunctions` | `boolean` | `true`  | Validates describe blocks against internal functions.                                    |
| `checkInternalVariables` | `boolean` | `true`  | Validates describe blocks against internal arrow functions and expressions.              |
| `checkReexports`         | `boolean` | `true`  | Scans re-exported symbols from local modules.                                            |
| `depth`                  | `number`  | `1`     | Expected describe block nesting level (`1` for inside root describe, `0` for top-level). |

## When Not To Use It

If your test suites are organized around business requirements or scenario names instead of source module functions, you should disable this rule.
