# vitest-strict-testing/require-test-file

Requires every source file to have a matching test file.

## Rationale

When source files exist without corresponding test suites, untested code accumulates over time. This rule ensures that every implementation module in your configured source directory has an associated test file, preventing untested logic from entering the repository.

## Rule Details

This rule inspects files in your configured `sourceDir` and verifies that a matching test file exists at the expected path in `testDir`.

### Incorrect

```text
# Source file exists on disk:
src/services/payment.ts

# Corresponding test file is missing:
tests/src/services/payment.test.ts (missing)
```

### Correct

```text
# Both files exist:
src/services/payment.ts
tests/src/services/payment.test.ts
```

In co-located setups (`testDir: null`):

```text
src/services/payment.ts
src/services/payment.test.ts
```

## Options

This rule relies on the global plugin configuration in `.oxlintrc.json` under `settings["vitest-strict-testing"]`:

| Option       | Type             | Default       | Description                                                                   |
| :----------- | :--------------- | :------------ | :---------------------------------------------------------------------------- |
| `sourceDir`  | `string`         | `"src"`       | Root directory for application source code.                                   |
| `testDir`    | `string \| null` | `"tests/src"` | Root directory for test files. Set to `null` for co-located tests.            |
| `testSuffix` | `string`         | `".test"`     | File suffix used for tests (for example, `".test"` or `".spec"`).             |
| `exclude`    | `string[]`       | `[]`          | Glob patterns of files to ignore (such as barrel files or declaration files). |

## When Not To Use It

If your project does not aim for 1:1 parity between source modules and unit test files, or if you test multiple modules together through higher-level integration tests, you can disable this rule. Barrel files (`index.ts`) and type declarations (`*.d.ts`) should typically be added to the `exclude` list rather than disabling the rule entirely.
