import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";

import { describe, expect, test } from "vitest";

const EXIT_CODE_SUCCESS = 0;
const EXIT_CODE_FAILURE = 1;
const CLI_TEST_TIMEOUT = 15_000;

function runOxlint(targetPath: string) {
  const rootDir = process.cwd();
  const configPath = path.resolve(rootDir, ".oxlintrc.json");

  return spawnSync("pnpm", ["exec", "oxlint", "-c", configPath, targetPath], {
    cwd: rootDir,
    encoding: "utf8",
  });
}

function createTempFixture(content: string) {
  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "oxlint-e2e-"));
  const temporaryFile = path.join(temporaryDirectory, "fixture.test.ts");
  fs.writeFileSync(temporaryFile, content, "utf8");
  return {
    filePath: temporaryFile,
    cleanup() {
      fs.rmSync(temporaryDirectory, { recursive: true, force: true });
    },
  };
}

describe("CLI End-to-End Verification", () => {
  test(
    "exempts E2E test files from unit-mapping rules",
    () => {
      const e2eTestPath = path.resolve(process.cwd(), "tests/e2e/cli.test.ts");
      const result = runOxlint(e2eTestPath);
      expect(result.status).toBe(EXIT_CODE_SUCCESS);
      expect(result.stdout).not.toContain("missingSourceFile");
      expect(result.stdout).not.toContain("mismatchedRootDescribe");
    },
    CLI_TEST_TIMEOUT,
  );

  test(
    "fails with exit code 1 and global-mock-cleanup message on violating fixture",
    () => {
      const code = [
        'import { afterEach, describe, test, vi } from "vitest";',
        'describe("suite", () => {',
        "  afterEach(() => { vi.restoreAllMocks(); });",
        '  test("run", () => {});',
        "});",
      ].join("\n");

      const fixture = createTempFixture(code);
      try {
        const result = runOxlint(fixture.filePath);
        expect(result.status).toBe(EXIT_CODE_FAILURE);
        expect(result.stdout).toContain("global-mock-cleanup");
        expect(result.stdout).toContain("Manual mock cleanup");
      } finally {
        fixture.cleanup();
      }
    },
    CLI_TEST_TIMEOUT,
  );

  test(
    "fails with exit code 1 on empty describe blocks",
    () => {
      const code = 'describe("empty suite", () => {});';
      const fixture = createTempFixture(code);
      try {
        const result = runOxlint(fixture.filePath);
        expect(result.status).toBe(EXIT_CODE_FAILURE);
        expect(result.stdout).toContain("no-empty-describe");
      } finally {
        fixture.cleanup();
      }
    },
    CLI_TEST_TIMEOUT,
  );
});
