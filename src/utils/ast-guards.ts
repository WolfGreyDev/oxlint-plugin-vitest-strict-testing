import type { Node as BaseNode, ESTree } from "@oxlint/plugins";

export type Node =
  | ESTree.Node
  | BaseNode
  | { readonly type: string; readonly [key: string]: unknown };
export type Identifier =
  | ESTree.IdentifierName
  | ESTree.IdentifierReference
  | ESTree.BindingIdentifier
  | ESTree.LabelIdentifier;
export type MemberExpression = ESTree.MemberExpression;
export type CallExpression = ESTree.CallExpression;
export type Literal =
  | ESTree.StringLiteral
  | ESTree.NumericLiteral
  | ESTree.BooleanLiteral
  | ESTree.NullLiteral
  | ESTree.BigIntLiteral
  | ESTree.RegExpLiteral;

function isNode(
  node: Node | null | undefined,
): node is Node & { readonly type: string; readonly value?: unknown } {
  return typeof node === "object" && node !== null && "type" in node;
}

export function isIdentifier(node: Node | null | undefined): node is Identifier {
  return isNode(node) && node.type === "Identifier";
}

export function isMemberExpression(node: Node | null | undefined): node is MemberExpression {
  return isNode(node) && node.type === "MemberExpression";
}

export function isCallExpression(node: Node | null | undefined): node is CallExpression {
  return isNode(node) && node.type === "CallExpression";
}

export function isStringLiteral(
  node: Node | null | undefined,
): node is Literal & { value: string } {
  return isNode(node) && node.type === "Literal" && typeof node.value === "string";
}

function stepCallee(node: ESTree.Node): ESTree.Node | null {
  if (isMemberExpression(node)) {
    return node.object;
  }
  if (isCallExpression(node)) {
    return node.callee;
  }
  return null;
}

export function getRootCallee(node: ESTree.Node | null | undefined): ESTree.Node | null {
  if (!node) {
    return null;
  }
  let currentNode: ESTree.Node = node;
  let next = stepCallee(currentNode);
  while (next !== null) {
    currentNode = next;
    next = stepCallee(currentNode);
  }
  return currentNode;
}

export function isDescribeCall(node: ESTree.CallExpression): boolean {
  const root = getRootCallee(node.callee);
  return isIdentifier(root) && root.name === "describe";
}

export function isTestCall(node: ESTree.CallExpression): boolean {
  const root = getRootCallee(node.callee);
  return isIdentifier(root) && (root.name === "test" || root.name === "it");
}

export function isRuleTesterRunCall(node: ESTree.CallExpression): boolean {
  if (isMemberExpression(node.callee) && isIdentifier(node.callee.property)) {
    return node.callee.property.name === "run";
  }
  return false;
}

function isRecordWithProperty(
  object: unknown,
  property: string,
): object is Record<string, unknown> {
  return typeof object === "object" && object !== null && property in object;
}

function getCookedValue(valueObject: Record<string, unknown>): string | null {
  if (typeof valueObject.cooked === "string") {
    return valueObject.cooked;
  }
  return null;
}

function getRawValue(valueObject: Record<string, unknown>): string | null {
  if (typeof valueObject.raw === "string") {
    return valueObject.raw;
  }
  return null;
}

function getTemplateValue(valueObject: unknown): string | null {
  if (!isRecordWithProperty(valueObject, "cooked") && !isRecordWithProperty(valueObject, "raw")) {
    return null;
  }
  return getCookedValue(valueObject) ?? getRawValue(valueObject);
}

function getTemplateElementValue(element: unknown): string | null {
  if (isRecordWithProperty(element, "value")) {
    return getTemplateValue(element.value);
  }
  return null;
}

export function isTemplateLiteral(node: Node | null | undefined): node is ESTree.TemplateLiteral {
  return isNode(node) && node.type === "TemplateLiteral";
}

export function isImportExpression(node: Node | null | undefined): node is ESTree.ImportExpression {
  return isNode(node) && node.type === "ImportExpression";
}

function getLiteralString(node: ESTree.Node): string | null {
  if (isStringLiteral(node)) {
    return node.value;
  }
  return null;
}

function getTemplateLiteralString(node: ESTree.Node): string | null {
  if (!isTemplateLiteral(node)) {
    return null;
  }
  if (node.expressions.length > 0 || node.quasis.length !== 1) {
    return null;
  }
  return getTemplateElementValue(node.quasis[0]);
}

function getFirstQuasiString(node: ESTree.TemplateLiteral): string | null {
  if (node.quasis.length === 0) {
    return null;
  }
  return getTemplateElementValue(node.quasis[0]);
}

export function getLeadingString(node: ESTree.Node | null | undefined): string | null {
  if (!node) {
    return null;
  }
  if (isStringLiteral(node)) {
    return node.value;
  }
  if (isTemplateLiteral(node)) {
    return getFirstQuasiString(node);
  }
  return null;
}

export function getStringValue(node: ESTree.Node | null | undefined): string | null {
  if (!node) {
    return null;
  }
  return getLiteralString(node) ?? getTemplateLiteralString(node);
}

export function isViObject(node: ESTree.Node): boolean {
  return isIdentifier(node) && (node.name === "vi" || node.name === "vitest");
}

export function getMemberPropertyName(node: ESTree.MemberExpression): string | null {
  if (node.computed) {
    return getStringValue(node.property);
  }
  if (isIdentifier(node.property)) {
    return node.property.name;
  }
  return null;
}

export function extractModuleSpecifier(
  argumentNode: ESTree.Node | null | undefined,
): string | null {
  if (!argumentNode) {
    return null;
  }
  if (isImportExpression(argumentNode)) {
    return getLeadingString(argumentNode.source);
  }
  return getLeadingString(argumentNode);
}
