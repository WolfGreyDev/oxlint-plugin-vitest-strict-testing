# vitest-strict-testing/no-empty-describe

Forbids empty `describe()` blocks containing no test cases or assertions.

## Rationale

Empty describe blocks often occur when developers scaffold test files or comment out test cases and forget to finish them. These blocks produce noise in test reports and create a false impression of test coverage.

## Rule Details

This rule reports any `describe()` call whose callback body contains no active `test()`, `it()`, or nested `describe()` statements.

### Incorrect

```typescript
describe("auth", () => {
  // Error: Empty describe block has no test cases
  describe("login", () => {});
});
```

### Correct

```typescript
describe("auth", () => {
  describe("login", () => {
    test("authenticates valid credentials", () => {
      expect(login("user", "pass")).toBe(true);
    });
  });
});
```

## When Not To Use It

There is rarely a reason to keep empty describe suites in production test files. If you are drafting new tests, you can temporarily disable the rule or add `test.todo()` calls.
