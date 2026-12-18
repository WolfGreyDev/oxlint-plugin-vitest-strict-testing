# vitest-strict-testing/require-source-file

Requires every unit test file to map to an existing source module.

## Rationale

During refactors or file deletions, test files can easily become orphaned. Orphaned tests continue running and consuming CI time while testing dead code or obsolete contracts. This rule ensures that every unit test file maps directly to an active source file.

## Rule Details

This rule checks that any test file located in `testDir` has a corresponding source module in `sourceDir`.

### Incorrect

```text
# Test file exists on disk:
tests/src/services/legacy-billing.test.ts

# Source file was deleted or renamed:
src/services/legacy-billing.ts (does not exist)
```

### Correct

```text
# Both source and test file exist:
src/services/billing.ts
tests/src/services/billing.test.ts
```

## End-to-End Test Exemption

Integration or end-to-end tests that verify multi-module workflows rather than individual files should be placed in the directory configured by `e2eDir` (for example, `tests/e2e`). Files within `e2eDir` are automatically exempted from this rule.

## Options

This rule uses the global plugin settings:

| Option      | Type             | Default       | Description                                                        |
| :---------- | :--------------- | :------------ | :----------------------------------------------------------------- |
| `sourceDir` | `string`         | `"src"`       | Root directory for application source code.                        |
| `testDir`   | `string \| null` | `"tests/src"` | Root directory for test files. Set to `null` for co-located tests. |
| `e2eDir`    | `string \| null` | `undefined`   | Directory for end-to-end tests. Files here are skipped.            |

## When Not To Use It

Disable this rule if you maintain standalone integration tests inside your unit test directory without separating them into a distinct `e2eDir`.
