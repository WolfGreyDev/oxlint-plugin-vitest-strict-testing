# vitest-strict-testing/no-root-level-tests

Forbids placing `test()` or `it()` calls directly inside the root `describe()` block.

## Rationale

In a structured unit test suite, individual tests should target a specific function, class, or unit of execution. Placing test cases directly inside the outermost file-level `describe()` flattens the hierarchy and makes it difficult to see which function or method is being verified.

## Rule Details

This rule requires test cases (`test` or `it`) to be wrapped in a nested `describe()` suite representing the specific unit under test.

### Incorrect

```typescript
// tests/src/services/payment.test.ts
describe("payment", () => {
  // Error: Test case is defined directly at the root describe level
  test("processes credit card transactions", () => {
    // ...
  });
});
```

### Correct

```typescript
// tests/src/services/payment.test.ts
describe("payment", () => {
  describe("processCreditCard", () => {
    test("processes credit card transactions", () => {
      // ...
    });
  });
});
```

## End-to-End Test Exemption

Files located in `e2eDir` are exempted from this rule because end-to-end tests frequently run linear test scenarios directly at the suite level.

## When Not To Use It

If your project organizes unit tests as a flat list of `test()` calls without grouping them into per-function `describe()` blocks, you can disable this rule.
