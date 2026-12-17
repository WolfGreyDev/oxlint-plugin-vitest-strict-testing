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

function isFunctionInitializer(node: ESTree.Node | null | undefined): boolean {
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
  declaration: ESTree.VariableDeclarator,
  targets: Map<string, TargetMeta>,
): void {
  if (isIdentifier(declaration.id) && isFunctionInitializer(declaration.init)) {
    targets.set(declaration.id.name, { node: declaration, kind: "internal variable" });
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
  for (const declaration of node.declarations) {
    trackInternalVariable(declaration, targets);
  }
}

function handleExportedFunction(declaration: ESTree.Node, targets: Map<string, TargetMeta>): void {
  if (isNamedNode(declaration) && isIdentifier(declaration.id)) {
    targets.set(declaration.id.name, { node: declaration, kind: "exported function" });
  }
}

function handleExportedClass(declaration: ESTree.Node, targets: Map<string, TargetMeta>): void {
  if (isNamedNode(declaration) && isIdentifier(declaration.id)) {
    targets.set(declaration.id.name, { node: declaration, kind: "exported class" });
  }
}

function getExportedVariableKind(
  isFunction: boolean,
  options: TargetHandlerOptions,
): TargetMeta["kind"] | null {
  if (isFunction) {
    return options.checkExports ? "exported function" : null;
  }
  return options.checkExportedVariables ? "exported variable" : null;
}

function trackExportedVariable(
  declaration: ESTree.VariableDeclarator,
  targets: Map<string, TargetMeta>,
  options: TargetHandlerOptions,
): void {
  if (!isIdentifier(declaration.id)) {
    return;
  }
  const kind = getExportedVariableKind(isFunctionInitializer(declaration.init), options);
  if (kind) {
    targets.set(declaration.id.name, { node: declaration, kind });
  }
}

function handleExportedVariable(
  declaration: ESTree.VariableDeclaration,
  targets: Map<string, TargetMeta>,
  options: TargetHandlerOptions,
): void {
  for (const variableDeclarator of declaration.declarations) {
    trackExportedVariable(variableDeclarator, targets, options);
  }
}

function handleExportFunctionOrClass(
  declaration: ESTree.Declaration,
  targets: Map<string, TargetMeta>,
): void {
  if (declaration.type === "FunctionDeclaration") {
    handleExportedFunction(declaration, targets);
  } else if (declaration.type === "ClassDeclaration") {
    handleExportedClass(declaration, targets);
  }
}

function handleExportDeclaration(
  declaration: ESTree.Declaration,
  targets: Map<string, TargetMeta>,
  options: TargetHandlerOptions,
): void {
  if (declaration.type === "VariableDeclaration") {
    handleExportedVariable(declaration, targets, options);
  } else if (options.checkExports) {
    handleExportFunctionOrClass(declaration, targets);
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
