# vitest-strict-testing/require-root-describe-match-file

Requires the outermost `describe()` suite title to match the source file base name.

## Rationale

Consistent test suite naming keeps test output structured and instantly recognizable in test reports. When the root `describe()` matches the source file name, navigating test results and filtering specific files in the test runner is straightforward.

## Rule Details

This rule verifies that the first argument of the outermost `describe()` call in a test file matches the base name of the corresponding source module without its extension.

### Incorrect

```typescript
// tests/src/services/payment.test.ts
// Error: Root describe title "PaymentService" does not match file base name "payment"
describe("PaymentService", () => {
  // ...
});
```

### Correct

```typescript
// tests/src/services/payment.test.ts
describe("payment", () => {
  // ...
});
```

## End-to-End Test Exemption

Files located in `e2eDir` are exempted from this rule because end-to-end suites typically use scenario or workflow titles (such as `"User Registration and Checkout Flow"`).

## Options

This rule uses the global plugin settings:

| Option      | Type             | Default       | Description                                                        |
| :---------- | :--------------- | :------------ | :----------------------------------------------------------------- |
| `sourceDir` | `string`         | `"src"`       | Root directory for application source code.                        |
| `testDir`   | `string \| null` | `"tests/src"` | Root directory for test files. Set to `null` for co-located tests. |
| `e2eDir`    | `string \| null` | `undefined`   | Directory for end-to-end tests. Files here are skipped.            |

## When Not To Use It

If you prefer custom, descriptive titles for root test suites rather than aligning suite titles with file names, you can disable this rule.
