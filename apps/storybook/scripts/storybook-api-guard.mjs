import {
  existsSync,
  readFileSync,
  readdirSync,
  realpathSync,
  statSync,
} from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import ts from "typescript"

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const repoRoot = realpathSync(path.resolve(appRoot, "..", ".."))

// Package names whose import, anywhere in the Storybook graph, sends API, auth or server traffic.
// Matches the name itself and every subpath (`@workspace/api/client/web`).
export const FORBIDDEN_PACKAGES = [
  "@workspace/api",
  "@workspace/deesse",
  "@workspace/database",
  "@workspace/core",
  "@workspace/cache",
  "@workspace/email",
  "@workspace/storage",
  "@workspace/mcp",
  "@workspace/env/server",
  "better-auth",
  "@better-auth",
  "@orpc",
  "hono",
  "@hono",
  "drizzle-orm",
  "postgres",
  "pg",
  "resend",
  "@upstash",
  "@aws-sdk",
]

// Repository-relative paths whose modules create product API or auth clients, or own the product container.
export const FORBIDDEN_PATHS = [
  "packages/api/",
  "packages/deesse/",
  "packages/database/",
  "packages/core/",
  "packages/cache/",
  "packages/email/",
  "packages/storage/",
  "packages/mcp/",
  "packages/env/src/server",
  "apps/app/",
  "apps/agent/",
  "apps/web/src/lib/orpc.ts",
  "apps/web/src/lib/auth-client.ts",
  "apps/web/src/components/footers/product-newsletter-signup.tsx",
]

const SOURCE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
])
const MODULE_EXTENSIONS = [
  "",
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".mdx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
]
const INDEX_FILES = ["index.ts", "index.tsx", "index.mdx", "index.js"]

export function collectStorybookRoots() {
  return [
    ...listSourceFiles(path.join(appRoot, ".storybook")),
    ...listSourceFiles(path.join(appRoot, "stories")),
  ]
}

// Reads the Vite aliases declared in `.storybook/main.ts`, so the guard follows the same mapping Storybook uses.
export function readStorybookAliases() {
  const mainPath = path.join(appRoot, ".storybook", "main.ts")
  const sourceFile = ts.createSourceFile(
    mainPath,
    readFileSync(mainPath, "utf8"),
    ts.ScriptTarget.Latest,
    true
  )
  const declarations = new Map()
  const entries = []

  const collect = (node) => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.initializer
    ) {
      declarations.set(node.name.text, node.initializer)
    }
    if (
      ts.isPropertyAssignment(node) &&
      propertyName(node.name) === "alias" &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      for (const property of node.initializer.properties) {
        if (ts.isPropertyAssignment(property) && propertyName(property.name)) {
          entries.push({
            find: propertyName(property.name),
            value: property.initializer,
          })
        }
      }
    }
    ts.forEachChild(node, collect)
  }
  collect(sourceFile)

  return entries.map(({ find, value }) => {
    const relative = findUrlPath(value, declarations)
    if (relative === undefined) {
      throw new Error(
        `The Storybook alias "${find}" does not point at a path under new URL(...).`
      )
    }
    return { find, replacement: path.resolve(path.dirname(mainPath), relative) }
  })
}

// Walks the import graph from `roots`. Returns violations with the chain that reaches them.
// Type-only imports are erased at compile time, so they are reported but not followed.
export function checkStorybookGraph({ roots, aliases = [] }) {
  const graph = {
    seen: new Set(),
    queue: [],
    violations: [],
    typeOnlyImports: [],
    externalPackages: new Set(),
  }

  for (const root of roots) {
    const file = realpathSync(root)
    enqueue(graph, file, [toRepoPath(file)])
  }

  for (let index = 0; index < graph.queue.length; index += 1) {
    const { file, chain } = graph.queue[index]
    inspectModule(graph, file, chain, aliases)
  }

  return {
    visited: graph.queue.map((item) => toRepoPath(item.file)),
    violations: graph.violations.map(({ chain, message }) => ({
      chain: chain.join(" -> "),
      message,
    })),
    typeOnlyImports: graph.typeOnlyImports,
    externalPackages: [...graph.externalPackages].sort(),
  }
}

function enqueue(graph, file, chain) {
  if (graph.seen.has(file)) return
  graph.seen.add(file)
  graph.queue.push({ file, chain })
}

function fail(graph, chain, message) {
  graph.violations.push({ chain, message })
}

function inspectModule(graph, file, chain, aliases) {
  const ownForbiddenPath = forbiddenPathReason(file)
  if (ownForbiddenPath) {
    fail(graph, chain, `is a forbidden module (${ownForbiddenPath})`)
  }
  for (const edge of scanEdges(file)) {
    inspectEdge(graph, { file, chain, edge, aliases })
  }
}

function inspectEdge(graph, { file, chain, edge, aliases }) {
  const location = `${toRepoPath(file)}:${edge.line}`

  if (edge.kind === "unsupported") {
    fail(
      graph,
      chain,
      `${location} uses ${edge.detail}, which the guard cannot follow`
    )
    return
  }
  if (edge.kind === "type") {
    graph.typeOnlyImports.push({ from: location, specifier: edge.specifier })
    return
  }
  if (isForbiddenPackage(edge.specifier)) {
    fail(
      graph,
      chain,
      `${location} imports forbidden package "${edge.specifier}"`
    )
    return
  }

  const resolved = resolveSpecifier(edge.specifier, file, aliases)
  if (resolved.kind === "external") {
    graph.externalPackages.add(edge.specifier)
    return
  }
  if (resolved.kind === "unresolved") {
    fail(
      graph,
      chain,
      `${location} imports "${edge.specifier}" which cannot be resolved (${resolved.reason})`
    )
    return
  }

  const targetForbiddenPath = forbiddenPathReason(resolved.file)
  if (targetForbiddenPath) {
    fail(
      graph,
      chain,
      `${location} imports "${edge.specifier}" which resolves to a forbidden module (${targetForbiddenPath})`
    )
    return
  }

  enqueue(graph, resolved.file, [...chain, toRepoPath(resolved.file)])
}

function scanEdges(file) {
  const extension = path.extname(file)
  if (SOURCE_EXTENSIONS.has(extension)) {
    return scanSourceEdges(file, readFileSync(file, "utf8"), extension)
  }
  if (extension === ".mdx") {
    return scanMdxEdges(readFileSync(file, "utf8"))
  }
  return []
}

function scanSourceEdges(file, text, extension) {
  const sourceFile = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKindFor(extension)
  )
  const edges = []

  const visit = (node) => {
    const line =
      sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line +
      1
    const edge =
      declarationEdge(node, line) ??
      (ts.isCallExpression(node) ? callEdge(node, line) : null)
    if (edge) edges.push(edge)
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)

  return edges
}

function declarationEdge(node, line) {
  if (
    ts.isImportDeclaration(node) &&
    ts.isStringLiteral(node.moduleSpecifier)
  ) {
    return {
      kind: node.importClause?.isTypeOnly ? "type" : "import",
      specifier: node.moduleSpecifier.text,
      line,
    }
  }
  if (
    ts.isExportDeclaration(node) &&
    node.moduleSpecifier &&
    ts.isStringLiteral(node.moduleSpecifier)
  ) {
    return {
      kind: node.isTypeOnly ? "type" : "import",
      specifier: node.moduleSpecifier.text,
      line,
    }
  }
  if (
    ts.isImportEqualsDeclaration(node) &&
    ts.isExternalModuleReference(node.moduleReference)
  ) {
    return { kind: "unsupported", detail: "import = require()", line }
  }
  return null
}

function callEdge(node, line) {
  const callee = node.expression
  if (callee.kind === ts.SyntaxKind.ImportKeyword) {
    const [argument] = node.arguments
    return argument && ts.isStringLiteralLike(argument)
      ? { kind: "import", specifier: argument.text, line }
      : {
          kind: "unsupported",
          detail: "import() with a non-literal specifier",
          line,
        }
  }
  if (isRequireCallee(callee)) {
    return { kind: "unsupported", detail: "require()", line }
  }
  if (isImportMetaGlob(callee)) {
    return { kind: "unsupported", detail: "import.meta.glob()", line }
  }
  return null
}

// MDX is not parsed by TypeScript. Its import statements are parsed as TSX after fenced code blocks are blanked
// (line numbers are kept), so documented examples are never read as imports.
function scanMdxEdges(text) {
  return scanSourceEdges("module.mdx", blankFencedCode(text), ".tsx")
}

function blankFencedCode(text) {
  let inFence = false
  return text
    .split("\n")
    .map((line) => {
      if (line.trimStart().startsWith("```")) {
        inFence = !inFence
        return ""
      }
      return inFence ? "" : line
    })
    .join("\n")
}

function resolveSpecifier(specifier, fromFile, aliases) {
  for (const alias of aliases) {
    if (specifier === alias.find || specifier.startsWith(`${alias.find}/`)) {
      return resolveModule(
        path.join(alias.replacement, specifier.slice(alias.find.length))
      )
    }
  }
  if (
    specifier.startsWith("./") ||
    specifier.startsWith("../") ||
    specifier.startsWith("/")
  ) {
    return resolveModule(path.resolve(path.dirname(fromFile), specifier))
  }
  return resolvePackage(specifier, fromFile)
}

function resolveModule(target) {
  const withoutJsExtension = target.replace(/\.[mc]?jsx?$/, "")
  const candidates = [
    ...MODULE_EXTENSIONS.map((extension) => `${target}${extension}`),
    ...INDEX_FILES.map((index) => path.join(target, index)),
  ]
  if (withoutJsExtension !== target) {
    candidates.push(`${withoutJsExtension}.ts`, `${withoutJsExtension}.tsx`)
  }
  const file = candidates.find(isFile)
  if (!file) {
    return { kind: "unresolved", reason: "no file matches this path" }
  }
  return { kind: "file", file: realpathSync(file) }
}

function resolvePackage(specifier, fromFile) {
  const parts = specifier.split("/")
  const packageName = specifier.startsWith("@")
    ? parts.slice(0, 2).join("/")
    : parts[0]
  const isWorkspacePackage = packageName.startsWith("@workspace/")
  const packageDir = findPackageDir(packageName, fromFile)

  if (!packageDir) {
    return isWorkspacePackage
      ? { kind: "unresolved", reason: "the workspace package is not installed" }
      : { kind: "external" }
  }

  const realDir = realpathSync(packageDir)
  const isWorkspaceSource =
    realDir.startsWith(`${repoRoot}${path.sep}`) &&
    !realDir.includes(`${path.sep}node_modules${path.sep}`)
  if (!isWorkspaceSource) {
    return { kind: "external" }
  }

  const subpath = `.${specifier.slice(packageName.length)}`
  const manifest = JSON.parse(
    readFileSync(path.join(realDir, "package.json"), "utf8")
  )
  const target = resolveExportTarget(manifest, subpath)
  if (!target) {
    return {
      kind: "unresolved",
      reason: `${packageName} does not export "${subpath}"`,
    }
  }
  return resolveModule(path.join(realDir, target))
}

function findPackageDir(packageName, fromFile) {
  for (const dir of ancestors(path.dirname(fromFile))) {
    const candidate = path.join(dir, "node_modules", packageName)
    if (existsSync(path.join(candidate, "package.json"))) return candidate
  }
  // A workspace package can import itself by name from inside its own tree.
  for (const dir of ancestors(path.dirname(fromFile))) {
    const manifest = path.join(dir, "package.json")
    if (
      existsSync(manifest) &&
      JSON.parse(readFileSync(manifest, "utf8")).name === packageName
    )
      return dir
  }
  return undefined
}

function resolveExportTarget(manifest, subpath) {
  if (manifest.exports === undefined) {
    if (subpath === ".") return manifest.module ?? manifest.main ?? "index.js"
    return subpath.slice(2)
  }

  let exportsMap = manifest.exports
  if (
    typeof exportsMap === "string" ||
    !Object.keys(exportsMap).some((key) => key.startsWith("."))
  ) {
    exportsMap = { ".": exportsMap }
  }
  if (Object.hasOwn(exportsMap, subpath)) {
    return conditionTarget(exportsMap[subpath])
  }
  for (const [key, value] of Object.entries(exportsMap)) {
    const star = key.indexOf("*")
    if (star === -1) continue
    const prefix = key.slice(0, star)
    const suffix = key.slice(star + 1)
    if (
      subpath.length >= prefix.length + suffix.length &&
      subpath.startsWith(prefix) &&
      subpath.endsWith(suffix)
    ) {
      const matched = subpath.slice(
        prefix.length,
        subpath.length - suffix.length
      )
      return conditionTarget(value)?.replaceAll("*", matched)
    }
  }
  return undefined
}

// Source-only resolution: `types` points at declaration output, so it is never followed.
function conditionTarget(value) {
  if (typeof value === "string") return value
  if (value && typeof value === "object") {
    return ["import", "default"]
      .map((condition) => value[condition])
      .find((target) => typeof target === "string")
  }
  return undefined
}

function isForbiddenPackage(specifier) {
  return FORBIDDEN_PACKAGES.some(
    (name) => specifier === name || specifier.startsWith(`${name}/`)
  )
}

function forbiddenPathReason(file) {
  const repoPath = toRepoPath(file)
  return FORBIDDEN_PATHS.find((prefix) => repoPath.startsWith(prefix))
}

function isRequireCallee(callee) {
  if (ts.isIdentifier(callee)) return callee.text === "require"
  return (
    ts.isPropertyAccessExpression(callee) &&
    ts.isIdentifier(callee.expression) &&
    callee.expression.text === "require"
  )
}

function scriptKindFor(extension) {
  if (extension === ".tsx") return ts.ScriptKind.TSX
  if (extension === ".jsx") return ts.ScriptKind.JSX
  if (extension === ".js" || extension === ".mjs" || extension === ".cjs")
    return ts.ScriptKind.JS
  return ts.ScriptKind.TS
}

function findUrlPath(node, declarations) {
  let found
  const visit = (current) => {
    if (found !== undefined) return
    const literal = urlLiteral(current)
    if (literal !== undefined) {
      found = literal
      return
    }
    if (ts.isIdentifier(current) && declarations.has(current.text)) {
      visit(declarations.get(current.text))
      return
    }
    ts.forEachChild(current, visit)
  }
  visit(node)
  return found
}

function urlLiteral(node) {
  if (
    !ts.isNewExpression(node) ||
    !ts.isIdentifier(node.expression) ||
    node.expression.text !== "URL"
  ) {
    return undefined
  }
  const [first] = node.arguments ?? []
  return first && ts.isStringLiteral(first) ? first.text : undefined
}

function isImportMetaGlob(callee) {
  return (
    ts.isPropertyAccessExpression(callee) &&
    ts.isMetaProperty(callee.expression) &&
    callee.name.text.startsWith("glob")
  )
}

function propertyName(name) {
  return ts.isIdentifier(name) || ts.isStringLiteral(name)
    ? name.text
    : undefined
}

function listSourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) return listSourceFiles(fullPath)
    return /\.(ts|tsx|mdx)$/.test(entry.name) ? [fullPath] : []
  })
}

function* ancestors(startDir) {
  let dir = startDir
  for (;;) {
    yield dir
    const parent = path.dirname(dir)
    if (parent === dir) return
    dir = parent
  }
}

function isFile(candidate) {
  return existsSync(candidate) && statSync(candidate).isFile()
}

function toRepoPath(file) {
  return path.relative(repoRoot, file).split(path.sep).join("/")
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const result = checkStorybookGraph({
    roots: collectStorybookRoots(),
    aliases: readStorybookAliases(),
  })
  console.log(
    `Storybook API guard visited ${result.visited.length} modules, skipped ${result.typeOnlyImports.length} type-only imports, and treated ${result.externalPackages.length} external packages as leaves.`
  )
  if (result.violations.length > 0) {
    for (const violation of result.violations) {
      console.error(`${violation.chain}: ${violation.message}`)
    }
    process.exitCode = 1
  }
}
