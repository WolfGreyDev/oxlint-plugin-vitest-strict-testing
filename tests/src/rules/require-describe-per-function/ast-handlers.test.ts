import { describe, expect, test } from "vitest";

import {
  handleExportNamedDeclaration,
  handleInternalVariable,
  handleNamedDeclaration,
} from "../../../../src/rules/require-describe-per-function/ast-handlers.js";

import type { ESTree } from "@oxlint/plugins";
import type {
  TargetHandlerOptions,
  TargetMeta,
} from "../../../../src/rules/require-describe-per-function/ast-handlers.js";

const DEFAULT_OPTIONS: TargetHandlerOptions = {
  checkExports: true,
  checkExportedVariables: true,
  checkInternalFunctions: true,
  checkInternalVariables: true,
};

describe("ast-handlers", () => {
  describe("handleNamedDeclaration", () => {
    test("tracks unexported named function declaration", () => {
      const targets = new Map<string, TargetMeta>();
      const node = {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "myHelper" },
      } as unknown as ESTree.Node;

      handleNamedDeclaration(node, targets, true);
      expect(targets.has("myHelper")).toBe(true);
      expect(targets.get("myHelper")?.kind).toBe("internal function");
    });

    test("ignores declaration when check is false", () => {
      const targets = new Map<string, TargetMeta>();
      const node = {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "myHelper" },
      } as unknown as ESTree.Node;

      handleNamedDeclaration(node, targets, false);
      expect(targets.size).toBe(0);
    });

    test("ignores declaration without an identifier id", () => {
      const targets = new Map<string, TargetMeta>();
      const node = {
        type: "FunctionDeclaration",
        id: null,
      } as unknown as ESTree.Node;

      handleNamedDeclaration(node, targets, true);
      expect(targets.size).toBe(0);
    });

    test("ignores exported function declaration", () => {
      const targets = new Map<string, TargetMeta>();
      const node = {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "exportedHelper" },
        parent: { type: "ExportNamedDeclaration" },
      } as unknown as ESTree.Node;

      handleNamedDeclaration(node, targets, true);
      expect(targets.size).toBe(0);
    });
  });

  describe("handleInternalVariable", () => {
    test("tracks unexported arrow function variable declaration", () => {
      const targets = new Map<string, TargetMeta>();
      const node = {
        type: "VariableDeclaration",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "calculateTotal" },
            init: { type: "ArrowFunctionExpression" },
          },
        ],
      } as unknown as ESTree.VariableDeclaration;

      handleInternalVariable(node, targets, true);
      expect(targets.has("calculateTotal")).toBe(true);
      expect(targets.get("calculateTotal")?.kind).toBe("internal variable");
    });

    test("ignores non-function variable declaration", () => {
      const targets = new Map<string, TargetMeta>();
      const node = {
        type: "VariableDeclaration",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "MAX_COUNT" },
            init: { type: "Literal", value: 100 },
          },
        ],
      } as unknown as ESTree.VariableDeclaration;

      handleInternalVariable(node, targets, true);
      expect(targets.size).toBe(0);
    });

    test("ignores declaration when checkInternalVariables is false", () => {
      const targets = new Map<string, TargetMeta>();
      const node = {
        type: "VariableDeclaration",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "calculateTotal" },
            init: { type: "ArrowFunctionExpression" },
          },
        ],
      } as unknown as ESTree.VariableDeclaration;

      handleInternalVariable(node, targets, false);
      expect(targets.size).toBe(0);
    });

    test("ignores exported variable declaration", () => {
      const targets = new Map<string, TargetMeta>();
      const node = {
        type: "VariableDeclaration",
        parent: { type: "ExportNamedDeclaration" },
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "calculateTotal" },
            init: { type: "ArrowFunctionExpression" },
          },
        ],
      } as unknown as ESTree.VariableDeclaration;

      handleInternalVariable(node, targets, true);
      expect(targets.size).toBe(0);
    });
  });

  describe("handleExportNamedDeclaration", () => {
    test("tracks exported function declaration", () => {
      const targets = new Map<string, TargetMeta>();
      const node = {
        type: "ExportNamedDeclaration",
        declaration: {
          type: "FunctionDeclaration",
          id: { type: "Identifier", name: "publicAction" },
        },
      } as unknown as ESTree.ExportNamedDeclaration;

      handleExportNamedDeclaration(node, targets, DEFAULT_OPTIONS);
      expect(targets.has("publicAction")).toBe(true);
      expect(targets.get("publicAction")?.kind).toBe("exported function");
    });

    test("tracks exported class declaration", () => {
      const targets = new Map<string, TargetMeta>();
      const node = {
        type: "ExportNamedDeclaration",
        declaration: {
          type: "ClassDeclaration",
          id: { type: "Identifier", name: "UserService" },
        },
      } as unknown as ESTree.ExportNamedDeclaration;

      handleExportNamedDeclaration(node, targets, DEFAULT_OPTIONS);
      expect(targets.has("UserService")).toBe(true);
      expect(targets.get("UserService")?.kind).toBe("exported class");
    });

    test("tracks exported function variable declarator", () => {
      const targets = new Map<string, TargetMeta>();
      const node = {
        type: "ExportNamedDeclaration",
        declaration: {
          type: "VariableDeclaration",
          declarations: [
            {
              type: "VariableDeclarator",
              id: { type: "Identifier", name: "formatName" },
              init: { type: "FunctionExpression" },
            },
          ],
        },
      } as unknown as ESTree.ExportNamedDeclaration;

      handleExportNamedDeclaration(node, targets, DEFAULT_OPTIONS);
      expect(targets.has("formatName")).toBe(true);
      expect(targets.get("formatName")?.kind).toBe("exported function");
    });

    test("tracks exported non-function variable declarator when checkExportedVariables is true", () => {
      const targets = new Map<string, TargetMeta>();
      const node = {
        type: "ExportNamedDeclaration",
        declaration: {
          type: "VariableDeclaration",
          declarations: [
            {
              type: "VariableDeclarator",
              id: { type: "Identifier", name: "CONFIG_URL" },
              init: { type: "Literal", value: "https://example.com" },
            },
          ],
        },
      } as unknown as ESTree.ExportNamedDeclaration;

      handleExportNamedDeclaration(node, targets, DEFAULT_OPTIONS);
      expect(targets.has("CONFIG_URL")).toBe(true);
      expect(targets.get("CONFIG_URL")?.kind).toBe("exported variable");
    });

    test("ignores node when declaration is missing", () => {
      const targets = new Map<string, TargetMeta>();
      const node = {
        type: "ExportNamedDeclaration",
        declaration: null,
      } as unknown as ESTree.ExportNamedDeclaration;

      handleExportNamedDeclaration(node, targets, DEFAULT_OPTIONS);
      expect(targets.size).toBe(0);
    });
  });
});
