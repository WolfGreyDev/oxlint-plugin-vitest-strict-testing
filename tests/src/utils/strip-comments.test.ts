import { describe, expect, test } from "vitest";

import { stripComments } from "../../../src/utils/strip-comments.js";

describe("strip-comments", () => {
  describe("stripComments", () => {
    test("removes single-line comments", () => {
      const input = "const a = 1; // comment\nconst b = 2;";
      const result = stripComments(input);
      expect(result).not.toContain("comment");
      expect(result).toContain("const a = 1;");
      expect(result).toContain("const b = 2;");
    });

    test("removes multi-line block comments", () => {
      const input = "const a = 1; /* block\ncomment */ const b = 2;";
      const result = stripComments(input);
      expect(result).not.toContain("block");
      expect(result).toContain("const a = 1;");
      expect(result).toContain("const b = 2;");
    });

    test("preserves single-line strings containing double slashes", () => {
      const input = 'const url = "https://wolfgrey.dev/api";';
      const result = stripComments(input);
      expect(result).toBe('const url = "https://wolfgrey.dev/api";');
    });

    test("preserves single-quoted strings containing comments syntax", () => {
      const input = "const path = 'http://example.com/*not-a-comment*/';";
      const result = stripComments(input);
      expect(result).toBe("const path = 'http://example.com/*not-a-comment*/';");
    });

    test("preserves template literals containing double slashes", () => {
      const input = "const tmpl = `//not a comment`;";
      const result = stripComments(input);
      expect(result).toBe("const tmpl = `//not a comment`;");
    });
  });
});
