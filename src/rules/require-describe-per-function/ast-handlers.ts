import { isIdentifier } from "../../utils/index.js";

import type { ESTree } from "@oxlint/plugins";

export type TargetMeta = {
  readonly node: ESTree.Node;
  readonly kind:
    | "internal function"
    | "internal variable"
    | "exported function"
    | "exported variable"
    | "exported class";
};

export type TargetHandlerOptions = {
  readonly checkExports: boolean;
  readonly checkExportedVariables: boolean;
  readonly checkInternalFunctions: boolean;
  readonly checkInternalVariables: boolean;
};

type NamedNode = ESTree.Node & {
  readonly id?: ESTree.Node | null;
  readonly parent?: ESTree.Node;
};

type WithParent = ESTree.Node & { readonly parent?: ESTree.Node };

function isFunctionInit(node: ESTree.Node | null | undefined): boolean {
  if (!node) {
    return false;
  }
  return node.type === "ArrowFunctionExpression" || node.type === "FunctionExpression";
}

function isNamedNode(node: ESTree.Node): node is NamedNode {
  return "id" in node;
}

function hasParent(node: ESTree.Node): node is WithParent {
  return typeof node === "object" && node !== null && "parent" in node;
}

function isExported(node: ESTree.Node): boolean {
  if (!hasParent(node)) {
    return false;
  }
  return node.parent?.type === "ExportNamedDeclaration";
}

function isEligibleNamedNode(node: ESTree.Node): node is NamedNode {
  return isNamedNode(node) && isIdentifier(node.id);
}

function shouldTrackNamedDeclaration(node: ESTree.Node, check: boolean): boolean {
  if (!check || !isEligibleNamedNode(node)) {
    return false;
  }
  return !isExported(node);
}

export function handleNamedDeclaration(
  node: ESTree.Node,
  targets: Map<string, TargetMeta>,
  check: boolean,
): void {
  if (shouldTrackNamedDeclaration(node, check) && isNamedNode(node) && isIdentifier(node.id)) {
    targets.set(node.id.name, { node, kind: "internal function" });
  }
}

function trackInternalVariable(
  decl: ESTree.VariableDeclarator,
  targets: Map<string, TargetMeta>,
): void {
  if (isIdentifier(decl.id) && isFunctionInit(decl.init)) {
    targets.set(decl.id.name, { node: decl, kind: "internal variable" });
  }
}

export function handleInternalVariable(
  node: ESTree.VariableDeclaration,
  targets: Map<string, TargetMeta>,
  checkInternalVariables: boolean,
): void {
  if (!checkInternalVariables || isExported(node)) {
    return;
  }
  for (const decl of node.declarations) {
    trackInternalVariable(decl, targets);
  }
}

function handleExportedFunction(decl: ESTree.Node, targets: Map<string, TargetMeta>): void {
  if (isNamedNode(decl) && isIdentifier(decl.id)) {
    targets.set(decl.id.name, { node: decl, kind: "exported function" });
  }
}

function handleExportedClass(decl: ESTree.Node, targets: Map<string, TargetMeta>): void {
  if (isNamedNode(decl) && isIdentifier(decl.id)) {
    targets.set(decl.id.name, { node: decl, kind: "exported class" });
  }
}

function getExportedVarKind(
  isFunc: boolean,
  options: TargetHandlerOptions,
): TargetMeta["kind"] | null {
  if (isFunc) {
    return options.checkExports ? "exported function" : null;
  }
  return options.checkExportedVariables ? "exported variable" : null;
}

function trackExportedVariable(
  decl: ESTree.VariableDeclarator,
  targets: Map<string, TargetMeta>,
  options: TargetHandlerOptions,
): void {
  if (!isIdentifier(decl.id)) {
    return;
  }
  const kind = getExportedVarKind(isFunctionInit(decl.init), options);
  if (kind) {
    targets.set(decl.id.name, { node: decl, kind });
  }
}

function handleExportedVariable(
  decl: ESTree.VariableDeclaration,
  targets: Map<string, TargetMeta>,
  options: TargetHandlerOptions,
): void {
  for (const varDecl of decl.declarations) {
    trackExportedVariable(varDecl, targets, options);
  }
}

function handleExportFunctionOrClass(
  decl: ESTree.Declaration,
  targets: Map<string, TargetMeta>,
): void {
  if (decl.type === "FunctionDeclaration") {
    handleExportedFunction(decl, targets);
  } else if (decl.type === "ClassDeclaration") {
    handleExportedClass(decl, targets);
  }
}

function handleExportDeclaration(
  decl: ESTree.Declaration,
  targets: Map<string, TargetMeta>,
  options: TargetHandlerOptions,
): void {
  if (decl.type === "VariableDeclaration") {
    handleExportedVariable(decl, targets, options);
  } else if (options.checkExports) {
    handleExportFunctionOrClass(decl, targets);
  }
}

export function handleExportNamedDeclaration(
  node: ESTree.ExportNamedDeclaration,
  targets: Map<string, TargetMeta>,
  options: TargetHandlerOptions,
): void {
  if (!node.declaration) {
    return;
  }
  handleExportDeclaration(node.declaration, targets, options);
}
