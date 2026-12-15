import { RuleTester } from "oxlint/plugins-dev";
import { afterEach, describe, test, vi } from "vitest";

RuleTester.describe = describe;
RuleTester.it = test;

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
