import * as ts from "typescript"

type SourceFile = { path: string; content: string }
type ImportEdge = { from: string; to: string }

const CODE_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".mts", ".cts", ".mjs", ".cjs"] as const
const BUTTON_ALIAS = "@/components/ui/button"

/** Validates only author supplied file strings. It never consults the host filesystem. */
export function validateDesignSystemImportGraph(files: SourceFile[], registryDependencies: string[]): void {
  const paths = new Set(files.map((file) => file.path))
  const edges: ImportEdge[] = []

  for (const file of files) {
    if (!isCodeFile(file.path)) continue
    const source = ts.createSourceFile(file.path, file.content, ts.ScriptTarget.Latest, true, scriptKind(file.path))
    const inspect = (node: ts.Node): void => {
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
        if (node.moduleSpecifier) {
          if (!ts.isStringLiteral(node.moduleSpecifier)) {
            throw importError(file.path, "has a non-literal module specifier")
          }
          const target = resolveImport(file.path, node.moduleSpecifier.text, paths, registryDependencies)
          if (target) edges.push({ from: file.path, to: target })
        }
      } else if (ts.isImportTypeNode(node)) {
        if (!ts.isLiteralTypeNode(node.argument) || !ts.isStringLiteral(node.argument.literal)) {
          throw importError(file.path, "has an unsupported non-literal type import")
        }
        const target = resolveImport(file.path, node.argument.literal.text, paths, registryDependencies)
        if (target) edges.push({ from: file.path, to: target })
      } else if (ts.isImportEqualsDeclaration(node)) {
        throw importError(file.path, "uses unsupported import-equals syntax")
      } else if (ts.isCallExpression(node)) {
        if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
          throw importError(file.path, "uses unsupported dynamic import()")
        }
        if (ts.isIdentifier(node.expression) && node.expression.text === "require") {
          throw importError(file.path, "uses unsupported require()")
        }
        if (ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === "require") {
          throw importError(file.path, "uses unsupported require()")
        }
        if (ts.isElementAccessExpression(node.expression)
          && ts.isStringLiteral(node.expression.argumentExpression)
          && node.expression.argumentExpression.text === "require") {
          throw importError(file.path, "uses unsupported require()")
        }
      }
      ts.forEachChild(node, inspect)
    }
    inspect(source)
  }

  rejectCycles(edges)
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
  if (specifier === BUTTON_ALIAS) {
    if (!registryDependencies.includes("button")) {
      throw new Error(`${importer}: ${specifier} requires registryDependencies to declare button.`)
    }
    return null
  }
  if (!specifier.startsWith("./") && !specifier.startsWith("../")) {
    throw new Error(`${importer}: unsupported import ${specifier}; only item-local imports and the declared Button alias are supported.`)
  }
  if (specifier.includes("\\") || specifier.includes(":") || specifier.includes("?") || specifier.includes("#")) {
    throw new Error(`${importer}: unsafe local import ${specifier}.`)
  }

  const base = importer.split("/").slice(0, -1)
  for (const segment of specifier.split("/")) {
    if (segment === "" || segment === ".") continue
    if (segment === "..") {
      if (base.length === 0) throw new Error(`${importer}: import ${specifier} traverses outside this registry item.`)
      base.pop()
    } else {
      base.push(segment)
    }
  }
  const stem = base.join("/")
  const candidates = importCandidates(stem, specifier)
  const matches = candidates.filter((candidate) => paths.has(candidate))
  if (matches.length === 0) throw new Error(`${importer}: import ${specifier} does not resolve to a declared registry file.`)
  if (matches.length > 1) throw new Error(`${importer}: import ${specifier} is ambiguous: ${matches.join(", ")}.`)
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
  if (/\.[^/]+$/.test(specifier)) {
    throw new Error(`Unsupported import extension in ${specifier}; source imports must resolve to TS, TSX, JS, or JSX files.`)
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
    if (cycleAt >= 0) throw new Error(`Local import cycle: ${[...active.slice(cycleAt), path].join(" -> ")}.`)
    if (visited.has(path)) return
    active.push(path)
    for (const dependency of graph.get(path) ?? []) visit(dependency)
    active.pop()
    visited.add(path)
  }
  for (const path of graph.keys()) visit(path)
}

function importError(path: string, detail: string): Error {
  return new Error(`${path}: ${detail}.`)
}
