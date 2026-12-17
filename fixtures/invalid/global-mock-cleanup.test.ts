import { afterEach, describe, test, vi } from "vitest";

describe("manualCleanup", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("run", () => {});
});
