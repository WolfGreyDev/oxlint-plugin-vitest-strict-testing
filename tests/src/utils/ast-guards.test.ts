import { describe, expect, test } from "vitest";

import {
  extractModuleSpecifier,
  getLeadingString,
  getMemberPropertyName,
  getRootCallee,
  getStringValue,
  isCallExpression,
  isDescribeCall,
  isIdentifier,
  isImportExpression,
  isMemberExpression,
  isRuleTesterRunCall,
  isStringLiteral,
  isTemplateLiteral,
  isTestCall,
  isViObject,
} from "../../../src/utils/ast-guards.js";

import type { ESTree } from "@oxlint/plugins";
import type { Node } from "../../../src/utils/ast-guards.js";

describe("ast-guards", () => {
  describe("isIdentifier", () => {
    test("returns true for Identifier node", () => {
      const node: Node = { type: "Identifier", name: "foo" };
      expect(isIdentifier(node)).toBe(true);
    });

    test("returns false for non-Identifier node", () => {
      const node: Node = { type: "Literal", value: "foo" };
      expect(isIdentifier(node)).toBe(false);
    });

    test("returns false for null and undefined", () => {
      expect(isIdentifier(null)).toBe(false);
      expect(isIdentifier(undefined)).toBe(false);
    });

    test("returns false for non-node objects and primitives", () => {
      const emptyObject: unknown = {};
      const stringValue: unknown = "identifier";
      const numericValue: unknown = 123;
      expect(isIdentifier(emptyObject as Node)).toBe(false);
      expect(isIdentifier(stringValue as Node)).toBe(false);
      expect(isIdentifier(numericValue as Node)).toBe(false);
    });
  });

  describe("isMemberExpression", () => {
    test("returns true for MemberExpression node", () => {
      const node: Node = {
        type: "MemberExpression",
        object: { type: "Identifier", name: "a" },
        property: { type: "Identifier", name: "b" },
        computed: false,
        optional: false,
      };
      expect(isMemberExpression(node)).toBe(true);
    });

    test("returns false for non-MemberExpression node", () => {
      const node: Node = { type: "Identifier", name: "foo" };
      expect(isMemberExpression(node)).toBe(false);
    });

    test("returns false for null and undefined", () => {
      expect(isMemberExpression(null)).toBe(false);
      expect(isMemberExpression(undefined)).toBe(false);
    });

    test("returns false for non-node objects and primitives", () => {
      const emptyObject: unknown = {};
      const booleanValue: unknown = true;
      expect(isMemberExpression(emptyObject as Node)).toBe(false);
      expect(isMemberExpression(booleanValue as Node)).toBe(false);
    });
  });

  describe("isCallExpression", () => {
    test("returns true for CallExpression node", () => {
      const node: Node = {
        type: "CallExpression",
        callee: { type: "Identifier", name: "foo" },
        arguments: [],
        optional: false,
      };
      expect(isCallExpression(node)).toBe(true);
    });

    test("returns false for non-CallExpression node", () => {
      const node: Node = { type: "Identifier", name: "foo" };
      expect(isCallExpression(node)).toBe(false);
    });

    test("returns false for null and undefined", () => {
      expect(isCallExpression(null)).toBe(false);
      expect(isCallExpression(undefined)).toBe(false);
    });

    test("returns false for non-node objects and primitives", () => {
      const emptyObject: unknown = {};
      const numericValue: unknown = 42;
      expect(isCallExpression(emptyObject as Node)).toBe(false);
      expect(isCallExpression(numericValue as Node)).toBe(false);
    });
  });

  describe("isStringLiteral", () => {
    test("returns true for string Literal node", () => {
      const node: Node = { type: "Literal", value: "hello" };
      expect(isStringLiteral(node)).toBe(true);
    });

    test("returns false for non-string Literal node", () => {
      const numericLiteral: Node = { type: "Literal", value: 123 };
      const booleanLiteral: Node = { type: "Literal", value: true };
      const nullValueLiteral: Node = { type: "Literal", value: null };
      const undefinedLiteral: Node = { type: "Literal", value: undefined };
      expect(isStringLiteral(numericLiteral)).toBe(false);
      expect(isStringLiteral(booleanLiteral)).toBe(false);
      expect(isStringLiteral(nullValueLiteral)).toBe(false);
      expect(isStringLiteral(undefinedLiteral)).toBe(false);
    });

    test("returns false for non-Literal node", () => {
      const node: Node = { type: "Identifier", name: "foo" };
      expect(isStringLiteral(node)).toBe(false);
    });

    test("returns false for null and undefined", () => {
      expect(isStringLiteral(null)).toBe(false);
      expect(isStringLiteral(undefined)).toBe(false);
    });

    test("returns false for non-node objects and primitives", () => {
      const emptyObject: unknown = {};
      const stringValue: unknown = "string";
      expect(isStringLiteral(emptyObject as Node)).toBe(false);
      expect(isStringLiteral(stringValue as Node)).toBe(false);
    });
  });

  describe("isTemplateLiteral", () => {
    test("returns true for TemplateLiteral node", () => {
      const node: Node = { type: "TemplateLiteral", quasis: [], expressions: [] };
      expect(isTemplateLiteral(node)).toBe(true);
    });

    test("returns false for non-TemplateLiteral node", () => {
      const node: Node = { type: "Identifier", name: "foo" };
      expect(isTemplateLiteral(node)).toBe(false);
    });

    test("returns false for null and undefined", () => {
      expect(isTemplateLiteral(null)).toBe(false);
      expect(isTemplateLiteral(undefined)).toBe(false);
    });

    test("returns false for non-node objects and primitives", () => {
      const emptyObject: unknown = {};
      const numericValue: unknown = 100;
      expect(isTemplateLiteral(emptyObject as Node)).toBe(false);
      expect(isTemplateLiteral(numericValue as Node)).toBe(false);
    });
  });

  describe("getRootCallee", () => {
    test("returns null when node is null or undefined", () => {
      expect(getRootCallee(null)).toBeNull();
      expect(getRootCallee(undefined)).toBeNull();
    });

    test("returns the node itself if it is not a MemberExpression or CallExpression", () => {
      const identifierNode = { type: "Identifier", name: "foo" } as unknown as ESTree.Node;
      expect(getRootCallee(identifierNode)).toBe(identifierNode);
    });

    test("extracts root callee from a MemberExpression", () => {
      const identifierNode = { type: "Identifier", name: "describe" } as unknown as ESTree.Node;
      const memberNode = {
        type: "MemberExpression",
        object: identifierNode,
        property: { type: "Identifier", name: "skip" },
      } as unknown as ESTree.Node;
      expect(getRootCallee(memberNode)).toBe(identifierNode);
    });

    test("extracts root callee from a CallExpression", () => {
      const identifierNode = { type: "Identifier", name: "describe" } as unknown as ESTree.Node;
      const callNode = {
        type: "CallExpression",
        callee: identifierNode,
        arguments: [],
      } as unknown as ESTree.Node;
      expect(getRootCallee(callNode)).toBe(identifierNode);
    });

    test("extracts root callee from nested MemberExpression and CallExpression chains", () => {
      const identifierNode = { type: "Identifier", name: "describe" } as unknown as ESTree.Node;
      const member1 = {
        type: "MemberExpression",
        object: identifierNode,
        property: { type: "Identifier", name: "each" },
      } as unknown as ESTree.Node;
      const call1 = {
        type: "CallExpression",
        callee: member1,
        arguments: [],
      } as unknown as ESTree.Node;
      const member2 = {
        type: "MemberExpression",
        object: call1,
        property: { type: "Identifier", name: "skip" },
      } as unknown as ESTree.Node;
      expect(getRootCallee(member2)).toBe(identifierNode);
    });
  });

  describe("isDescribeCall", () => {
    test("returns true for direct describe call", () => {
      const callNode = {
        type: "CallExpression",
        callee: { type: "Identifier", name: "describe" },
        arguments: [],
      } as unknown as ESTree.CallExpression;
      expect(isDescribeCall(callNode)).toBe(true);
    });

    test("returns true for chained describe calls", () => {
      const callee = {
        type: "MemberExpression",
        object: { type: "Identifier", name: "describe" },
        property: { type: "Identifier", name: "skip" },
      } as unknown as ESTree.Node;
      const callNode = {
        type: "CallExpression",
        callee,
        arguments: [],
      } as unknown as ESTree.CallExpression;
      expect(isDescribeCall(callNode)).toBe(true);
    });

    test("returns false for non-describe function calls", () => {
      const callNode = {
        type: "CallExpression",
        callee: { type: "Identifier", name: "test" },
        arguments: [],
      } as unknown as ESTree.CallExpression;
      expect(isDescribeCall(callNode)).toBe(false);
    });

    test("returns false when root callee is not an Identifier", () => {
      const callNode = {
        type: "CallExpression",
        callee: { type: "FunctionExpression" },
        arguments: [],
      } as unknown as ESTree.CallExpression;
      expect(isDescribeCall(callNode)).toBe(false);
    });
  });

  describe("isTestCall", () => {
    test("returns true for direct test call", () => {
      const callNode = {
        type: "CallExpression",
        callee: { type: "Identifier", name: "test" },
        arguments: [],
      } as unknown as ESTree.CallExpression;
      expect(isTestCall(callNode)).toBe(true);
    });

    test("returns true for direct it call", () => {
      const callNode = {
        type: "CallExpression",
        callee: { type: "Identifier", name: "it" },
        arguments: [],
      } as unknown as ESTree.CallExpression;
      expect(isTestCall(callNode)).toBe(true);
    });

    test("returns true for chained test calls", () => {
      const callee = {
        type: "MemberExpression",
        object: { type: "Identifier", name: "test" },
        property: { type: "Identifier", name: "only" },
      } as unknown as ESTree.Node;
      const callNode = {
        type: "CallExpression",
        callee,
        arguments: [],
      } as unknown as ESTree.CallExpression;
      expect(isTestCall(callNode)).toBe(true);
    });

    test("returns true for chained it calls", () => {
      const callee = {
        type: "MemberExpression",
        object: { type: "Identifier", name: "it" },
        property: { type: "Identifier", name: "skip" },
      } as unknown as ESTree.Node;
      const callNode = {
        type: "CallExpression",
        callee,
        arguments: [],
      } as unknown as ESTree.CallExpression;
      expect(isTestCall(callNode)).toBe(true);
    });

    test("returns false for describe calls", () => {
      const callNode = {
        type: "CallExpression",
        callee: { type: "Identifier", name: "describe" },
        arguments: [],
      } as unknown as ESTree.CallExpression;
      expect(isTestCall(callNode)).toBe(false);
    });

    test("returns false for arbitrary function calls", () => {
      const callNode = {
        type: "CallExpression",
        callee: { type: "Identifier", name: "customRunner" },
        arguments: [],
      } as unknown as ESTree.CallExpression;
      expect(isTestCall(callNode)).toBe(false);
    });

    test("returns false when root callee is not an Identifier", () => {
      const callNode = {
        type: "CallExpression",
        callee: { type: "ArrowFunctionExpression" },
        arguments: [],
      } as unknown as ESTree.CallExpression;
      expect(isTestCall(callNode)).toBe(false);
    });
  });

  describe("getStringValue", () => {
    test("returns null for null or undefined node", () => {
      expect(getStringValue(null)).toBeNull();
      expect(getStringValue(undefined)).toBeNull();
    });

    test("returns string value for string Literal", () => {
      const node = { type: "Literal", value: "my-test" } as unknown as ESTree.Node;
      expect(getStringValue(node)).toBe("my-test");
    });

    test("returns null for non-string Literal", () => {
      const node = { type: "Literal", value: 123 } as unknown as ESTree.Node;
      expect(getStringValue(node)).toBeNull();
    });

    test("returns cooked string value for simple TemplateLiteral", () => {
      const node = {
        type: "TemplateLiteral",
        expressions: [],
        quasis: [
          {
            type: "TemplateElement",
            value: { cooked: "suite name", raw: "suite name" },
          },
        ],
      } as unknown as ESTree.Node;
      expect(getStringValue(node)).toBe("suite name");
    });

    test("returns raw string value when cooked is not a string", () => {
      const node = {
        type: "TemplateLiteral",
        expressions: [],
        quasis: [
          {
            type: "TemplateElement",
            value: { cooked: null, raw: "raw suite name" },
          },
        ],
      } as unknown as ESTree.Node;
      expect(getStringValue(node)).toBe("raw suite name");
    });

    test("returns null when neither cooked nor raw is string in TemplateLiteral value", () => {
      const node = {
        type: "TemplateLiteral",
        expressions: [],
        quasis: [
          {
            type: "TemplateElement",
            value: { cooked: 123, raw: 456 },
          },
        ],
      } as unknown as ESTree.Node;
      expect(getStringValue(node)).toBeNull();
    });

    test("returns null when TemplateElement value is not a record with cooked or raw", () => {
      const node = {
        type: "TemplateLiteral",
        expressions: [],
        quasis: [
          {
            type: "TemplateElement",
            value: {},
          },
        ],
      } as unknown as ESTree.Node;
      expect(getStringValue(node)).toBeNull();
    });

    test("returns null when TemplateElement has no value property", () => {
      const node = {
        type: "TemplateLiteral",
        expressions: [],
        quasis: [
          {
            type: "TemplateElement",
          },
        ],
      } as unknown as ESTree.Node;
      expect(getStringValue(node)).toBeNull();
    });

    test("returns null for TemplateLiteral with expressions", () => {
      const node = {
        type: "TemplateLiteral",
        expressions: [{ type: "Identifier", name: "id" }],
        quasis: [
          {
            type: "TemplateElement",
            value: { cooked: "name", raw: "name" },
          },
        ],
      } as unknown as ESTree.Node;
      expect(getStringValue(node)).toBeNull();
    });

    test("returns null for TemplateLiteral with quasis length not equal to 1", () => {
      const emptyQuasis = {
        type: "TemplateLiteral",
        expressions: [],
        quasis: [],
      } as unknown as ESTree.Node;
      expect(getStringValue(emptyQuasis)).toBeNull();

      const multipleQuasis = {
        type: "TemplateLiteral",
        expressions: [],
        quasis: [
          {
            type: "TemplateElement",
            value: { cooked: "a", raw: "a" },
          },
          {
            type: "TemplateElement",
            value: { cooked: "b", raw: "b" },
          },
        ],
      } as unknown as ESTree.Node;
      expect(getStringValue(multipleQuasis)).toBeNull();
    });

    test("returns null for non-Literal and non-TemplateLiteral nodes", () => {
      const idNode = { type: "Identifier", name: "foo" } as unknown as ESTree.Node;
      expect(getStringValue(idNode)).toBeNull();
    });
  });

  describe("isRuleTesterRunCall", () => {
    test("returns true for tester.run call", () => {
      const callNode = {
        type: "CallExpression",
        callee: {
          type: "MemberExpression",
          object: { type: "Identifier", name: "tester" },
          property: { type: "Identifier", name: "run" },
        },
        arguments: [],
      } as unknown as ESTree.CallExpression;
      expect(isRuleTesterRunCall(callNode)).toBe(true);
    });

    test("returns false for non-run method call", () => {
      const callNode = {
        type: "CallExpression",
        callee: {
          type: "MemberExpression",
          object: { type: "Identifier", name: "tester" },
          property: { type: "Identifier", name: "other" },
        },
        arguments: [],
      } as unknown as ESTree.CallExpression;
      expect(isRuleTesterRunCall(callNode)).toBe(false);
    });

    test("returns false when callee is not a MemberExpression", () => {
      const callNode = {
        type: "CallExpression",
        callee: { type: "Identifier", name: "run" },
        arguments: [],
      } as unknown as ESTree.CallExpression;
      expect(isRuleTesterRunCall(callNode)).toBe(false);
    });
  });

  describe("isImportExpression", () => {
    test("returns true for ImportExpression node", () => {
      const node: Node = {
        type: "ImportExpression",
        source: { type: "Literal", value: "./service" },
        options: null,
        phase: null,
      };
      expect(isImportExpression(node)).toBe(true);
    });

    test("returns false for non-ImportExpression node", () => {
      const node: Node = {
        type: "CallExpression",
        callee: { type: "Identifier", name: "import" },
        arguments: [],
        optional: false,
      };
      expect(isImportExpression(node)).toBe(false);
    });

    test("returns false for null and undefined", () => {
      expect(isImportExpression(null)).toBe(false);
      expect(isImportExpression(undefined)).toBe(false);
    });

    test("returns false for non-node objects and primitives", () => {
      const emptyObject: Node = { type: "Unknown" };
      const primitiveValue = "import" as unknown as Node;
      expect(isImportExpression(emptyObject)).toBe(false);
      expect(isImportExpression(primitiveValue)).toBe(false);
    });
  });

  describe("getLeadingString", () => {
    test("returns null for null or undefined node", () => {
      expect(getLeadingString(null)).toBeNull();
      expect(getLeadingString(undefined)).toBeNull();
    });

    test("returns string value for string Literal", () => {
      const node = { type: "Literal", value: "./service" } as unknown as ESTree.Node;
      expect(getLeadingString(node)).toBe("./service");
    });

    test("returns null for non-string Literal", () => {
      const node = { type: "Literal", value: 123 } as unknown as ESTree.Node;
      expect(getLeadingString(node)).toBeNull();
    });

    test("returns cooked string value for simple TemplateLiteral", () => {
      const node = {
        type: "TemplateLiteral",
        expressions: [],
        quasis: [
          {
            type: "TemplateElement",
            value: { cooked: "@/utils/format", raw: "@/utils/format" },
          },
        ],
      } as unknown as ESTree.Node;
      expect(getLeadingString(node)).toBe("@/utils/format");
    });

    test("returns raw string value when cooked is null in TemplateLiteral", () => {
      const node = {
        type: "TemplateLiteral",
        expressions: [],
        quasis: [
          {
            type: "TemplateElement",
            value: { cooked: null, raw: "#shared/api" },
          },
        ],
      } as unknown as ESTree.Node;
      expect(getLeadingString(node)).toBe("#shared/api");
    });

    test("returns first quasi string value for TemplateLiteral with expressions", () => {
      const node = {
        type: "TemplateLiteral",
        expressions: [{ type: "Identifier", name: "name" }],
        quasis: [
          {
            type: "TemplateElement",
            value: { cooked: "./services/", raw: "./services/" },
          },
          {
            type: "TemplateElement",
            value: { cooked: "", raw: "" },
          },
        ],
      } as unknown as ESTree.Node;
      expect(getLeadingString(node)).toBe("./services/");
    });

    test("returns null for TemplateLiteral with empty quasis array", () => {
      const node = {
        type: "TemplateLiteral",
        expressions: [],
        quasis: [],
      } as unknown as ESTree.Node;
      expect(getLeadingString(node)).toBeNull();
    });

    test("returns null for non-Literal and non-TemplateLiteral nodes", () => {
      const node = { type: "Identifier", name: "myMod" } as unknown as ESTree.Node;
      expect(getLeadingString(node)).toBeNull();
    });
  });

  describe("isViObject", () => {
    test("returns true for Identifier named vi", () => {
      const node = { type: "Identifier", name: "vi" } as unknown as ESTree.Node;
      expect(isViObject(node)).toBe(true);
    });

    test("returns true for Identifier named vitest", () => {
      const node = { type: "Identifier", name: "vitest" } as unknown as ESTree.Node;
      expect(isViObject(node)).toBe(true);
    });

    test("returns false for other Identifiers and non-Identifiers", () => {
      const otherIdentifier = { type: "Identifier", name: "jest" } as unknown as ESTree.Node;
      const literal = { type: "Literal", value: "vi" } as unknown as ESTree.Node;
      expect(isViObject(otherIdentifier)).toBe(false);
      expect(isViObject(literal)).toBe(false);
    });
  });

  describe("getMemberPropertyName", () => {
    test("returns identifier name for uncomputed member expression", () => {
      const member = {
        type: "MemberExpression",
        object: { type: "Identifier", name: "vi" },
        property: { type: "Identifier", name: "mock" },
        computed: false,
      } as unknown as ESTree.MemberExpression;
      expect(getMemberPropertyName(member)).toBe("mock");
    });

    test("returns literal value for computed string literal member expression", () => {
      const member = {
        type: "MemberExpression",
        object: { type: "Identifier", name: "vi" },
        property: { type: "Literal", value: "doMock" },
        computed: true,
      } as unknown as ESTree.MemberExpression;
      expect(getMemberPropertyName(member)).toBe("doMock");
    });

    test("returns string value for computed template literal member expression", () => {
      const member = {
        type: "MemberExpression",
        object: { type: "Identifier", name: "vi" },
        property: {
          type: "TemplateLiteral",
          expressions: [],
          quasis: [{ type: "TemplateElement", value: { cooked: "importMock", raw: "importMock" } }],
        },
        computed: true,
      } as unknown as ESTree.MemberExpression;
      expect(getMemberPropertyName(member)).toBe("importMock");
    });

    test("returns null for non-string computed properties", () => {
      const member = {
        type: "MemberExpression",
        object: { type: "Identifier", name: "vi" },
        property: { type: "Literal", value: 123 },
        computed: true,
      } as unknown as ESTree.MemberExpression;
      expect(getMemberPropertyName(member)).toBeNull();
    });

    test("returns null for uncomputed member expression with non-identifier property", () => {
      const member = {
        type: "MemberExpression",
        object: { type: "Identifier", name: "vi" },
        property: { type: "Literal", value: "mock" },
        computed: false,
      } as unknown as ESTree.MemberExpression;
      expect(getMemberPropertyName(member)).toBeNull();
    });
  });

  describe("extractModuleSpecifier", () => {
    test("returns null for null or undefined argument", () => {
      expect(extractModuleSpecifier(null)).toBeNull();
      expect(extractModuleSpecifier(undefined)).toBeNull();
    });

    test("extracts string from StringLiteral", () => {
      const arg = { type: "Literal", value: "./service" } as unknown as ESTree.Node;
      expect(extractModuleSpecifier(arg)).toBe("./service");
    });

    test("extracts string from TemplateLiteral with or without expressions", () => {
      const staticTemplate = {
        type: "TemplateLiteral",
        expressions: [],
        quasis: [{ type: "TemplateElement", value: { cooked: "./service", raw: "./service" } }],
      } as unknown as ESTree.Node;
      const dynamicTemplate = {
        type: "TemplateLiteral",
        expressions: [{ type: "Identifier", name: "name" }],
        quasis: [{ type: "TemplateElement", value: { cooked: "./service/", raw: "./service/" } }],
      } as unknown as ESTree.Node;

      expect(extractModuleSpecifier(staticTemplate)).toBe("./service");
      expect(extractModuleSpecifier(dynamicTemplate)).toBe("./service/");
    });

    test("extracts specifier from dynamic import expression", () => {
      const importExpr = {
        type: "ImportExpression",
        source: { type: "Literal", value: "./local-service" },
      } as unknown as ESTree.Node;
      expect(extractModuleSpecifier(importExpr)).toBe("./local-service");
    });

    test("returns null for unextractable arguments like numbers or identifiers", () => {
      const numNode = { type: "Literal", value: 123 } as unknown as ESTree.Node;
      const idNode = { type: "Identifier", name: "dynamicVar" } as unknown as ESTree.Node;
      expect(extractModuleSpecifier(numNode)).toBeNull();
      expect(extractModuleSpecifier(idNode)).toBeNull();
    });
  });
});
