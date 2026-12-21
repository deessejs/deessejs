import { readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, extname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import ts from "typescript"
import { SOURCE_ALIAS_WORKSPACES } from "./oxlint/source-alias.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const COMPONENT_ROOTS = ["apps/app/components", "apps/web/src/components"]
const SOURCE_EXTENSIONS = [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs"]
const TYPESCRIPT_FOR_JAVASCRIPT = { ".js": [".ts", ".tsx"], ".jsx": [".tsx"], ".mjs": [".mts"], ".cjs": [".cts"] }
const IGNORED_DIRECTORIES = new Set([".next", ".turbo", "coverage", "dist", "node_modules"])
const UI_PACKAGE = "@workspace/ui"
const NETWORK_GLOBALS = new Set(["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "sendBeacon"])
const GLOBAL_OBJECTS = new Set(["window", "globalThis", "self", "navigator"])
const SERVER_ACTION_DIRECTIVE = "use server"

const FORBIDDEN_PACKAGES = [
  [/^@workspace\/(api|auth|database)(\/|$)/, "product API, auth or database package"],
  [/^@workspace\/env\/server$/, "server environment package"],
  [/^@orpc\//, "oRPC runtime client"],
  [/^better-auth(\/|$)/, "Better Auth runtime"],
  [/^@better-auth\/[^/]+\/client(\/|$)/, "Better Auth runtime client"],
  [/^@tanstack\/(react-query|query-core)(\/|$)/, "query client"],
  [/^(next\/headers|server-only)$/, "server-only module"],
  [/^(drizzle-orm|postgres)(\/|$)/, "database driver"],
  [/^(axios|ky|swr|ws)(\/|$)/, "network client library"],
]

const FORBIDDEN_FILES = [
  [/^apps\/app\/lib\/(client|auth-client|orpc[^/]*)\.[cm]?[jt]sx?$/, "app service client module"],
  [/^apps\/web\/src\/lib\/(orpc|auth-client)\.[cm]?[jt]sx?$/, "web service client module"],
]

function toPosix(path) {
  return path.split(sep).join("/")
}

function isFile(path) {
  try {
    return statSync(path).isFile()
  } catch {
    return false
  }
}

function forbiddenPackage(specifier) {
  const match = FORBIDDEN_PACKAGES.find(([pattern]) => pattern.test(specifier))
  return match ? match[1] : null
}

function forbiddenFile(relativePath) {
  const match = FORBIDDEN_FILES.find(([pattern]) => pattern.test(relativePath))
  return match ? match[1] : null
}

function resolveFile(base) {
  const ext = extname(base)
  if (TYPESCRIPT_FOR_JAVASCRIPT[ext]) {
    const stem = base.slice(0, -ext.length)
    for (const candidate of [...TYPESCRIPT_FOR_JAVASCRIPT[ext].map((alternative) => stem + alternative), base]) {
      if (isFile(candidate)) return { path: candidate, asset: false }
    }
    return null
  }
  if (isFile(base)) return { path: base, asset: !SOURCE_EXTENSIONS.includes(ext) }
  for (const alternative of SOURCE_EXTENSIONS) {
    if (isFile(base + alternative)) return { path: base + alternative, asset: false }
  }
  for (const alternative of SOURCE_EXTENSIONS) {
    const index = join(base, `index${alternative}`)
    if (isFile(index)) return { path: index, asset: false }
  }
  return null
}

function workspacePackages(root) {
  const packages = new Map()
  const packagesDirectory = join(root, "packages")
  let entries = []
  try {
    entries = readdirSync(packagesDirectory, { withFileTypes: true })
  } catch {
    return packages
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const directory = join(packagesDirectory, entry.name)
    const manifest = join(directory, "package.json")
    if (!isFile(manifest)) continue
    const parsed = JSON.parse(readFileSync(manifest, "utf8"))
    const exportsField = parsed.exports ?? parsed.main ?? "./index.js"
    const isConditionMap = typeof exportsField === "object" && !Object.keys(exportsField).some((key) => key.startsWith("."))
    const exportsMap = typeof exportsField === "string" || isConditionMap ? { ".": exportsField } : exportsField
    packages.set(parsed.name, { directory, exports: exportsMap })
  }
  return packages
}

function conditionTarget(target) {
  if (typeof target === "string") return target
  if (!target || typeof target !== "object") return undefined
  return conditionTarget(target.import ?? target.default ?? target.types)
}

export function exportTarget(exportsMap, subpath) {
  if (Object.hasOwn(exportsMap, subpath)) return conditionTarget(exportsMap[subpath])
  const matches = []
  for (const [key, value] of Object.entries(exportsMap)) {
    const stars = [...key.matchAll(/\*/g)]
    if (stars.length !== 1) continue
    const star = stars[0].index
    const prefix = key.slice(0, star)
    const suffix = key.slice(star + 1)
    if (subpath.length < prefix.length + suffix.length || !subpath.startsWith(prefix) || !subpath.endsWith(suffix)) continue
    const captured = subpath.slice(prefix.length, subpath.length - suffix.length)
    const target = conditionTarget(value)
    if (typeof target !== "string") return undefined
    matches.push(target.replaceAll("*", captured))
  }
  // Multiple matching patterns require Node's specificity ordering. Reject them
  // as unresolved so this checker never accepts a path it resolved differently.
  if (matches.length !== 1) return undefined
  return matches[0]
}

function resolveWorkspaceFile(specifier, context) {
  const segments = specifier.split("/")
  const name = segments.slice(0, 2).join("/")
  const pkg = context.packages.get(name)
  if (!pkg) return null
  const target = exportTarget(pkg.exports, "." + specifier.slice(name.length))
  if (!target) return null
  const sourceTarget = target.startsWith("./dist/") ? target.replace("./dist/", "./src/").replace(/\.d\.ts$/, ".js") : target
  return resolveFile(join(pkg.directory, sourceTarget))
}

// The `@/` alias of an importer resolves in its own workspace's source root, the
// same map the source alias rule uses.
function aliasRootOf(importer, root) {
  const workspace = Object.keys(SOURCE_ALIAS_WORKSPACES).find((name) => importer.startsWith(name + "/"))
  return workspace === undefined ? null : join(root, workspace, SOURCE_ALIAS_WORKSPACES[workspace])
}

function resolveSpecifier(specifier, importer, context) {
  const forbidden = forbiddenPackage(specifier)
  if (forbidden) return { kind: "forbidden", reason: forbidden, file: null }
  if (specifier === UI_PACKAGE || specifier.startsWith(`${UI_PACKAGE}/`)) return { kind: "allowed" }

  let resolved = null
  if (specifier.startsWith("@/")) {
    const aliasRoot = aliasRootOf(importer, context.root)
    if (aliasRoot) resolved = resolveFile(join(aliasRoot, specifier.slice(2)))
  } else if (specifier.startsWith("./") || specifier.startsWith("../")) {
    resolved = resolveFile(resolve(context.root, dirname(importer), specifier))
  } else if (specifier.startsWith("@workspace/")) {
    resolved = resolveWorkspaceFile(specifier, context)
  } else {
    return { kind: "external" }
  }
  if (!resolved) return { kind: "unresolved" }
  if (resolved.asset) return { kind: "asset" }

  const relativePath = toPosix(relative(context.root, resolved.path))
  const reason = forbiddenFile(relativePath)
  if (reason) return { kind: "forbidden", reason, file: relativePath }
  return { kind: "file", path: relativePath }
}

function importIsTypeOnly(clause) {
  if (!clause) return false
  if (clause.isTypeOnly) return true
  if (clause.name) return false
  const bindings = clause.namedBindings
  if (!bindings || !ts.isNamedImports(bindings)) return false
  return bindings.elements.length > 0 && bindings.elements.every((element) => element.isTypeOnly)
}

function exportIsTypeOnly(node) {
  if (node.isTypeOnly) return true
  const clause = node.exportClause
  return Boolean(clause && ts.isNamedExports(clause) && clause.elements.length > 0 && clause.elements.every((element) => element.isTypeOnly))
}

function isNameOf(parent, node) {
  if (ts.isShorthandPropertyAssignment(parent)) return false
  return parent.name === node || parent.propertyName === node
}

function lineOf(sourceFile, node) {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1
}

function directivesOf(statements) {
  const directives = []
  for (const statement of statements) {
    if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) break
    directives.push(statement.expression.text)
  }
  return directives
}

function analyzeSource(text, relativePath) {
  const kind = /\.[jt]sx$/.test(relativePath) ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const sourceFile = ts.createSourceFile(relativePath, text, ts.ScriptTarget.Latest, true, kind)
  const runtime = []
  const typeOnly = []
  const sites = []
  const serverAction = directivesOf(sourceFile.statements).includes(SERVER_ACTION_DIRECTIVE)

  const addEdge = (list, specifier, node) => list.push({ specifier, line: lineOf(sourceFile, node) })
  const addSite = (siteKind, detail, node) => sites.push({ kind: siteKind, detail, line: lineOf(sourceFile, node) })

  function visit(node) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const list = importIsTypeOnly(node.importClause) ? typeOnly : runtime
      addEdge(list, node.moduleSpecifier.text, node)
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      const list = exportIsTypeOnly(node) ? typeOnly : runtime
      addEdge(list, node.moduleSpecifier.text, node)
    } else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
      const expression = node.moduleReference.expression
      if (ts.isStringLiteral(expression)) addEdge(runtime, expression.text, node)
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal)) {
      addEdge(typeOnly, node.argument.literal.text, node)
    } else if (ts.isCallExpression(node)) {
      const callee = node.expression
      const isDynamicImport = callee.kind === ts.SyntaxKind.ImportKeyword
      const isRequire = ts.isIdentifier(callee) && callee.text === "require"
      if (isDynamicImport || isRequire) {
        const argument = node.arguments[0]
        if (argument && (ts.isStringLiteral(argument) || ts.isNoSubstitutionTemplateLiteral(argument))) {
          addEdge(runtime, argument.text, node)
        } else {
          addSite("computed-specifier", isDynamicImport ? "dynamic import" : "require", node)
        }
      }
    } else if (
      ts.isFunctionLike(node) &&
      node.body &&
      ts.isBlock(node.body) &&
      directivesOf(node.body.statements).includes(SERVER_ACTION_DIRECTIVE)
    ) {
      addSite("server-action", "inline", node)
    } else if (ts.isIdentifier(node) && NETWORK_GLOBALS.has(node.text)) {
      const parent = node.parent
      if (ts.isPropertyAccessExpression(parent) && parent.name === node) {
        if (ts.isIdentifier(parent.expression) && GLOBAL_OBJECTS.has(parent.expression.text)) {
          addSite("network", node.text, node)
        }
      } else if (!isNameOf(parent, node)) {
        addSite("network", node.text, node)
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(sourceFile)
  return { runtime, typeOnly, sites, serverAction }
}

function listComponentFiles(root) {
  const files = []
  function walk(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!IGNORED_DIRECTORIES.has(entry.name)) walk(join(directory, entry.name))
      } else if (SOURCE_EXTENSIONS.includes(extname(entry.name))) {
        files.push(toPosix(relative(root, join(directory, entry.name))))
      }
    }
  }
  for (const componentRoot of COMPONENT_ROOTS) {
    try {
      walk(join(root, componentRoot))
    } catch (error) {
      if (error.code !== "ENOENT") throw error
    }
  }
  return files.sort()
}

export function checkRenderLayerBoundary(root = ROOT) {
  const absoluteRoot = resolve(root)
  const context = { root: absoluteRoot, packages: workspacePackages(absoluteRoot), analyses: new Map(), resolutions: new Map() }
  const components = listComponentFiles(absoluteRoot)
  const violations = new Map()
  const typeOnly = new Map()
  const reached = new Set()

  function analysisOf(relativePath) {
    if (!context.analyses.has(relativePath)) {
      const text = readFileSync(join(absoluteRoot, relativePath), "utf8")
      context.analyses.set(relativePath, analyzeSource(text, relativePath))
    }
    return context.analyses.get(relativePath)
  }

  function resolutionOf(importer, specifier) {
    const key = `${importer}\0${specifier}`
    if (!context.resolutions.has(key)) context.resolutions.set(key, resolveSpecifier(specifier, importer, context))
    return context.resolutions.get(key)
  }

  function report(key, entry, chain) {
    if (!violations.has(key)) violations.set(key, { ...entry, components: new Set(), chain })
    violations.get(key).components.add(chain[0])
  }

  for (const component of components) {
    const visited = new Set([component])
    const queue = [{ module: component, chain: [component] }]
    for (let index = 0; index < queue.length; index++) {
      const { module, chain } = queue[index]
      reached.add(module)
      const analysis = analysisOf(module)
      if (analysis.serverAction) {
        report(`${module}:server-module`, { module, line: 1, kind: "server-action", detail: "module" }, chain)
      }
      for (const site of analysis.sites) {
        if (site.kind === "network") {
          report(`${module}:${site.line}:network:${site.detail}`, { module, line: site.line, kind: "network", detail: site.detail }, chain)
        } else if (site.kind === "server-action") {
          report(`${module}:${site.line}:server-action`, { module, line: site.line, kind: "server-action", detail: "inline" }, chain)
        } else {
          report(`${module}:${site.line}:computed`, { module, line: site.line, kind: "computed-specifier", detail: site.detail }, chain)
        }
      }
      for (const edge of analysis.typeOnly) {
        typeOnly.set(`${module}:${edge.line}:${edge.specifier}`, { module, line: edge.line, specifier: edge.specifier })
      }
      for (const edge of analysis.runtime) {
        const result = resolutionOf(module, edge.specifier)
        const siteKey = `${module}:${edge.line}:import:${edge.specifier}`
        if (result.kind === "forbidden") {
          const detail = { module, line: edge.line, kind: "forbidden-import", detail: edge.specifier, reason: result.reason, file: result.file }
          report(siteKey, detail, chain)
        } else if (result.kind === "unresolved") {
          report(siteKey, { module, line: edge.line, kind: "unresolved", detail: edge.specifier }, chain)
        } else if (result.kind === "file" && !visited.has(result.path)) {
          visited.add(result.path)
          queue.push({ module: result.path, chain: [...chain, result.path] })
        }
      }
    }
  }

  return {
    components,
    reached: [...reached].sort(),
    typeOnly: [...typeOnly.values()].sort((a, b) => (a.module === b.module ? a.line - b.line : a.module.localeCompare(b.module))),
    violations: [...violations.values()].sort((a, b) => (a.module === b.module ? a.line - b.line : a.module.localeCompare(b.module))),
  }
}

function describe(violation) {
  if (violation.kind === "forbidden-import") {
    const file = violation.file ? ` (${violation.file})` : ""
    return `imports ${violation.detail}${file}, which is in the ${violation.reason} category that components must not reach`
  }
  if (violation.kind === "network") return `calls ${violation.detail}, direct networking is not allowed in components`
  if (violation.kind === "server-action") {
    return violation.detail === "module"
      ? 'is a server action module ("use server"), which components must not import'
      : 'declares an inline server action ("use server"), which components must not contain'
  }
  if (violation.kind === "computed-specifier") return `${violation.detail} with a computed specifier cannot be verified`
  return `cannot resolve ${violation.detail}, so the render boundary cannot be verified`
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = checkRenderLayerBoundary(ROOT)
  for (const violation of result.violations) {
    console.error(`${violation.module}:${violation.line}: ${describe(violation)}`)
    console.error(`  reached from ${violation.components.size} component(s), e.g. ${violation.chain.join(" -> ")}`)
  }
  console.log(
    `Render layer boundary: ${result.components.length} component files scanned, ${result.reached.length} modules reached, ` +
      `${result.typeOnly.length} type-only imports excluded, ${result.violations.length} violation(s).`
  )
  if (result.violations.length) process.exitCode = 1
}
