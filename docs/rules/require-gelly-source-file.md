# vitest-strict-testing/require-gelly-source-file

Requires Gelly query and filter test files to have a corresponding `.gelly` source file.

## Rationale

Gelly is a database query language where filters and queries are defined in `.gelly` files. When writing test suites targeting these files, this rule ensures the underlying `.gelly` source file exists at the expected path and prevents orphaned test suites when Gelly files are renamed or removed.

## Rule Details

This rule checks that any Gelly test file maps to an active `.gelly` file on disk.

### Incorrect

```text
# Gelly test file exists on disk:
fixtures/userFilter.test.ts

# Gelly source file is missing:
fixtures/userFilter.gelly (missing)
```

### Correct

```text
# Both files exist:
fixtures/userFilter.gelly
fixtures/userFilter.test.ts
```

## When Not To Use It

If your project does not use the Gelly query language or `.gelly` files, you can disable this rule.
