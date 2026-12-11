import { CoreInternalError } from "../errors/index.js"
import * as ts from "typescript"

type SourceFile = { path: string; content: string }
type ImportEdge = { from: string; to: string }

const CODE_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".mts", ".cts", ".mjs", ".cjs"] as const
const BUTTON_ALIAS = "@/components/ui/button"
const UNSUPPORTED_LOADER_REFERENCES = new Set([
  "require",
  "module",
  "createRequire",
  "__webpack_require__",
  "__non_webpack_require__",
  "importScripts",
  "System",
  "eval",
  "Function",
])
const UNSUPPORTED_LOADER_PROPERTIES = new Set([
  "require",
  "createRequire",
  "getBuiltinModule",
  "importModuleDynamically",
])

/** Validates only author supplied file strings. It never consults the host filesystem. */
export function validateDesignSystemImportGraph(files: SourceFile[], registryDependencies: string[]): void {
  const paths = new Set(files.map((file) => file.path))
  const edges: ImportEdge[] = []

  for (const file of files) {
    if (!isCodeFile(file.path)) continue
    edges.push(...collectFileImportEdges(file, paths, registryDependencies))
  }

  rejectCycles(edges)
}

function collectFileImportEdges(file: SourceFile, paths: Set<string>, registryDependencies: string[]): ImportEdge[] {
  const source = ts.createSourceFile(file.path, file.content, ts.ScriptTarget.Latest, true, scriptKind(file.path))
  const parseDiagnostics: unknown = Reflect.get(source, "parseDiagnostics")
  if (!Array.isArray(parseDiagnostics) || parseDiagnostics.length > 0) {
    throw importError(file.path, "contains unsupported or invalid TypeScript syntax")
  }
  const edges: ImportEdge[] = []
  const visit = (node: ts.Node): void => {
    collectNodeImportEdge(node, file.path, paths, registryDependencies, edges)
    ts.forEachChild(node, visit)
  }
  visit(source)
  return edges
}

function collectNodeImportEdge(
  node: ts.Node,
  importer: string,
  paths: Set<string>,
  registryDependencies: string[],
  edges: ImportEdge[],
): void {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
    addStaticModuleEdge(node.moduleSpecifier, importer, paths, registryDependencies, edges)
  } else if (ts.isImportTypeNode(node)) {
    addTypeImportEdge(node, importer, paths, registryDependencies, edges)
  } else if (ts.isImportEqualsDeclaration(node)) {
    throw importError(importer, "uses unsupported import-equals syntax")
  }
  assertSupportedLoaderReference(node, importer)
}

function addStaticModuleEdge(
  specifierNode: ts.Expression | undefined,
  importer: string,
  paths: Set<string>,
  registryDependencies: string[],
  edges: ImportEdge[],
): void {
  if (!specifierNode) return
  if (!ts.isStringLiteral(specifierNode)) throw importError(importer, "has a non-literal module specifier")
  addResolvedEdge(specifierNode.text, importer, paths, registryDependencies, edges)
}

function addTypeImportEdge(
  node: ts.ImportTypeNode,
  importer: string,
  paths: Set<string>,
  registryDependencies: string[],
  edges: ImportEdge[],
): void {
  if (!ts.isLiteralTypeNode(node.argument) || !ts.isStringLiteral(node.argument.literal)) {
    throw importError(importer, "has an unsupported non-literal type import")
  }
  addResolvedEdge(node.argument.literal.text, importer, paths, registryDependencies, edges)
}

function addResolvedEdge(
  specifier: string,
  importer: string,
  paths: Set<string>,
  registryDependencies: string[],
  edges: ImportEdge[],
): void {
  const target = resolveImport(importer, specifier, paths, registryDependencies)
  if (target) edges.push({ from: importer, to: target })
}

function assertSupportedLoaderReference(node: ts.Node, importer: string): void {
  if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
    throw importError(importer, "uses unsupported dynamic import()")
  }
  if (ts.isIdentifier(node) && UNSUPPORTED_LOADER_REFERENCES.has(node.text)) {
    throw importError(importer, `references unsupported loader capability ${node.text}`)
  }
  if (ts.isMetaProperty(node) && node.keywordToken === ts.SyntaxKind.ImportKeyword) {
    throw importError(importer, "references unsupported import.meta capability")
  }
  if (ts.isPropertyAccessExpression(node) && UNSUPPORTED_LOADER_PROPERTIES.has(node.name.text)) {
    throw importError(importer, `references unsupported loader capability ${node.name.text}`)
  }
  if (ts.isElementAccessExpression(node)
    && node.argumentExpression
    && ts.isStringLiteralLike(node.argumentExpression)
    && UNSUPPORTED_LOADER_PROPERTIES.has(node.argumentExpression.text)) {
    throw importError(importer, `references unsupported loader capability ${node.argumentExpression.text}`)
  }
}

function isCodeFile(path: string): boolean {
  return CODE_EXTENSIONS.some((extension) => path.endsWith(extension))
}

function scriptKind(path: string): ts.ScriptKind {
  return path.endsWith(".tsx") || path.endsWith(".jsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS
}

function resolveImport(
  importer: string,
  specifier: string,
  paths: Set<string>,
  registryDependencies: string[],
): string | null {
  if (specifier === BUTTON_ALIAS) return validateButtonDependency(importer, specifier, registryDependencies)
  assertLocalImportSpecifier(importer, specifier)
  const stem = resolveLocalImportPath(importer, specifier)
  return requireUniqueImport(importer, specifier, importCandidates(stem, specifier), paths)
}

function validateButtonDependency(importer: string, specifier: string, registryDependencies: string[]): null {
  if (!registryDependencies.includes("button")) {
    throw new CoreInternalError(`${importer}: ${specifier} requires registryDependencies to declare button.`)
  }
  return null
}

function assertLocalImportSpecifier(importer: string, specifier: string): void {
  const isRelative = specifier.startsWith("./") || specifier.startsWith("../")
  if (!isRelative) {
    throw new CoreInternalError(`${importer}: unsupported import ${specifier}; only item-local imports and the declared Button alias are supported.`)
  }
  if (specifier.includes("\\") || specifier.includes(":") || specifier.includes("?") || specifier.includes("#")) {
    throw new CoreInternalError(`${importer}: unsafe local import ${specifier}.`)
  }
}

function resolveLocalImportPath(importer: string, specifier: string): string {
  const base = importer.split("/").slice(0, -1)
  for (const segment of specifier.split("/")) resolvePathSegment(importer, specifier, base, segment)
  return base.join("/")
}

function resolvePathSegment(importer: string, specifier: string, base: string[], segment: string): void {
  if (segment === "" || segment === ".") return
  if (segment !== "..") {
    base.push(segment)
    return
  }
  if (base.length === 0) throw new CoreInternalError(`${importer}: import ${specifier} traverses outside this registry item.`)
  base.pop()
}

function requireUniqueImport(importer: string, specifier: string, candidates: string[], paths: Set<string>): string | null {
  const matches = candidates.filter((candidate) => paths.has(candidate))
  if (matches.length === 0) throw new CoreInternalError(`${importer}: import ${specifier} does not resolve to a declared registry file.`)
  if (matches.length > 1) throw new CoreInternalError(`${importer}: import ${specifier} is ambiguous: ${matches.join(", ")}.`)
  return matches[0] ?? null
}

function importCandidates(stem: string, specifier: string): string[] {
  const explicitExtension = CODE_EXTENSIONS.find((extension) => specifier.endsWith(extension))
  if (explicitExtension) {
    const exact = [stem]
    if (explicitExtension === ".js") exact.push(`${stem.slice(0, -3)}.ts`, `${stem.slice(0, -3)}.tsx`)
    if (explicitExtension === ".jsx") exact.push(`${stem.slice(0, -4)}.tsx`)
    if (explicitExtension === ".mjs") exact.push(`${stem.slice(0, -4)}.mts`)
    if (explicitExtension === ".cjs") exact.push(`${stem.slice(0, -4)}.cts`)
    return exact
  }
  if (specifier.lastIndexOf(".") > specifier.lastIndexOf("/")) {
    throw new CoreInternalError(`Unsupported import extension in ${specifier}; source imports must resolve to TS, TSX, JS, or JSX files.`)
  }
  return [...CODE_EXTENSIONS.map((extension) => `${stem}${extension}`), ...CODE_EXTENSIONS.map((extension) => `${stem}/index${extension}`)]
}

function rejectCycles(edges: ImportEdge[]): void {
  const graph = new Map<string, string[]>()
  for (const edge of edges) graph.set(edge.from, [...(graph.get(edge.from) ?? []), edge.to])
  const active: string[] = []
  const visited = new Set<string>()
  const visit = (path: string): void => {
    const cycleAt = active.indexOf(path)
    if (cycleAt >= 0) throw new CoreInternalError(`Local import cycle: ${[...active.slice(cycleAt), path].join(" -> ")}.`)
    if (visited.has(path)) return
    active.push(path)
    for (const dependency of graph.get(path) ?? []) visit(dependency)
    active.pop()
    visited.add(path)
  }
  for (const path of graph.keys()) visit(path)
}

function importError(path: string, detail: string): Error {
  return new CoreInternalError(`${path}: ${detail}.`)
}
