# vitest-strict-testing/require-describe-per-function

Requires every declared function, class, or exported variable in a source file to have a matching `describe("<name>")` suite in its test file.

> **Alias:** `vitest-strict-testing/require-describe-per-export` is an alias for this rule.

## Rationale

When unit test suites are structured around function names, developers can immediately locate tests for a specific function. When functions are added, renamed, or removed, this rule flags missing or outdated test suites at lint time before running tests.

## Rule Details

This rule analyzes declarations in source files and inspects the corresponding test file to verify that a `describe("<identifier>")` block exists at the expected nesting depth.

### Incorrect

```typescript
// src/services/user.ts
export function registerUser() {}
export function deleteUser() {}

// tests/src/services/user.test.ts
describe("user", () => {
  describe("registerUser", () => {
    test("registers user", () => {});
  });

  // Error: Missing describe("deleteUser") block
});
```

### Correct

```typescript
// src/services/user.ts
export function registerUser() {}
export function deleteUser() {}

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

## Options

This rule accepts an optional options object in your rule configuration:

```json
{
  "rules": {
    "vitest-strict-testing/require-describe-per-function": [
      "error",
      {
        "checkExports": true,
        "checkExportedVariables": false,
        "checkInternalFunctions": true,
        "checkInternalVariables": true,
        "depth": 1
      }
    ]
  }
}
```

| Option                   | Type      | Default | Description                                                                              |
| :----------------------- | :-------- | :------ | :--------------------------------------------------------------------------------------- |
| `checkExports`           | `boolean` | `true`  | Checks exported function and class declarations.                                         |
| `checkExportedVariables` | `boolean` | `false` | Checks exported constant or variable declarations.                                       |
| `checkInternalFunctions` | `boolean` | `true`  | Checks unexported, internal function declarations.                                       |
| `checkInternalVariables` | `boolean` | `true`  | Checks unexported arrow functions or function expressions assigned to variables.         |
| `depth`                  | `number`  | `1`     | Expected describe block nesting level (`1` for inside root describe, `0` for top-level). |

## When Not To Use It

If your testing style prefers grouping tests by high-level behaviors or scenarios rather than individual function names, you should disable this rule.
