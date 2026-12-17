import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";

export const EXIT_CODE_SUCCESS = 0;
export const EXIT_CODE_FAILURE = 1;
export const CLI_TEST_TIMEOUT = 15_000;

export type OxlintRunOptions = {
  readonly filename?: string;
  readonly extraArgs?: readonly string[];
  readonly settings?: Record<string, unknown>;
  readonly rules?: Record<string, unknown>;
};

export type OxlintRunResult = {
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
};

function resolvePluginPath(): string {
  return path.resolve(process.cwd(), "dist/index.mjs");
}

type OxlintExecutionParameters = {
  readonly executionDirectory: string;
  readonly configPath: string;
  readonly targetPath: string;
  readonly extraArgs?: readonly string[];
};

function executeOxlintProcess(parameters: OxlintExecutionParameters): OxlintRunResult {
  const argumentsList = [
    "exec",
    "oxlint",
    "-c",
    parameters.configPath,
    parameters.targetPath,
    ...(parameters.extraArgs ?? []),
  ];
  return spawnSync("pnpm", argumentsList, {
    cwd: process.cwd(),
    encoding: "utf8",
  });
}

function buildFixtureSettings(settings?: Record<string, unknown>) {
  if (!settings) {
    return undefined;
  }
  return { "vitest-strict-testing": settings };
}

function buildFixtureConfiguration(options?: OxlintRunOptions) {
  const rules = options?.rules ?? {};
  return {
    jsPlugins: [resolvePluginPath()],
    rules,
    settings: buildFixtureSettings(options?.settings),
  };
}

function writeFixtureFiles(
  temporaryDirectory: string,
  content: string,
  options?: OxlintRunOptions,
): { targetFilePath: string; configFilePath: string } {
  const targetFilename = options?.filename ?? "sample.test.ts";
  const targetFilePath = path.join(temporaryDirectory, targetFilename);
  const configFilePath = path.join(temporaryDirectory, ".oxlintrc.json");

  fs.mkdirSync(path.dirname(targetFilePath), { recursive: true });
  fs.writeFileSync(targetFilePath, content, "utf8");

  const configuration = buildFixtureConfiguration(options);
  fs.writeFileSync(configFilePath, JSON.stringify(configuration, null, 2), "utf8");

  return { targetFilePath, configFilePath };
}

export function runOxlintFixture(content: string, options?: OxlintRunOptions): OxlintRunResult {
  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "oxlint-e2e-fixture-"));
  try {
    const { targetFilePath, configFilePath } = writeFixtureFiles(
      temporaryDirectory,
      content,
      options,
    );
    return executeOxlintProcess({
      executionDirectory: temporaryDirectory,
      configPath: configFilePath,
      targetPath: targetFilePath,
      extraArgs: options?.extraArgs,
    });
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
}

function writeWorkspaceFiles(temporaryDirectory: string, files: Record<string, string>): void {
  for (const [relativePath, content] of Object.entries(files)) {
    const fullPath = path.join(temporaryDirectory, relativePath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, content, "utf8");
  }
}

function buildWorkspaceConfiguration(options?: OxlintRunOptions) {
  return {
    jsPlugins: [resolvePluginPath()],
    rules: options?.rules ?? {},
    settings: {
      "vitest-strict-testing": {
        sourceDir: "src",
        testDir: "tests",
        ...options?.settings,
      },
    },
  };
}

export function runOxlintWorkspace(
  files: Record<string, string>,
  targetRelativePath: string,
  options?: OxlintRunOptions,
): OxlintRunResult {
  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "oxlint-e2e-workspace-"));
  const configFilePath = path.join(temporaryDirectory, ".oxlintrc.json");
  const targetFullPath = path.join(temporaryDirectory, targetRelativePath);

  try {
    writeWorkspaceFiles(temporaryDirectory, files);
    const configuration = buildWorkspaceConfiguration(options);
    fs.writeFileSync(configFilePath, JSON.stringify(configuration, null, 2), "utf8");

    return executeOxlintProcess({
      executionDirectory: temporaryDirectory,
      configPath: configFilePath,
      targetPath: targetFullPath,
      extraArgs: options?.extraArgs,
    });
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
}

export function runOxlintHost(
  targetRelativePath: string,
  extraArgs?: readonly string[],
): OxlintRunResult {
  const rootDirectory = process.cwd();
  const configPath = path.resolve(rootDirectory, ".oxlintrc.json");
  const targetFullPath = path.resolve(rootDirectory, targetRelativePath);

  return executeOxlintProcess({
    executionDirectory: rootDirectory,
    configPath,
    targetPath: targetFullPath,
    extraArgs,
  });
}

function buildFixturePathConfiguration(ruleName: string, options?: OxlintRunOptions) {
  return {
    jsPlugins: [resolvePluginPath()],
    rules: {
      [ruleName]: "error",
      ...options?.rules,
    },
    settings: buildFixtureSettings(options?.settings),
  };
}

export function runOxlintFixturePath(
  fixtureRelativePath: string,
  ruleName: string,
  options?: OxlintRunOptions,
): OxlintRunResult {
  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "oxlint-e2e-config-"));
  const configFilePath = path.join(temporaryDirectory, ".oxlintrc.json");
  const targetFullPath = path.resolve(process.cwd(), fixtureRelativePath);

  try {
    const configuration = buildFixturePathConfiguration(ruleName, options);
    fs.writeFileSync(configFilePath, JSON.stringify(configuration, null, 2), "utf8");

    return executeOxlintProcess({
      executionDirectory: process.cwd(),
      configPath: configFilePath,
      targetPath: targetFullPath,
      extraArgs: ["--no-ignore", ...(options?.extraArgs ?? [])],
    });
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
}
