import { readdir, readFile } from "node:fs/promises"
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import ts from "typescript"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const PACKAGES = ["core", "api"]
const SOURCE_EXTENSIONS = new Set([".cjs", ".cts", ".js", ".jsx", ".mjs", ".mts", ".ts", ".tsx"])
const IGNORED_DIRECTORIES = new Set([".next", ".turbo", "coverage", "dist", "node_modules"])
const DATABASE_PACKAGE = "@workspace/database"
const QUERY_ENTRYPOINT = /^@workspace\/database\/queries\/[a-z][a-z0-9-]*$/

function normalized(value) {
  return value.split(sep).join("/")
}

function isWithin(path, parent) {
  const pathRelative = relative(parent, path)
  return pathRelative === "" || (!pathRelative.startsWith(`..${sep}`) && pathRelative !== ".." && !isAbsolute(pathRelative))
}

function isDatabasePath(path, root) {
  const absolute = resolve(path)
  return isWithin(absolute, join(root, "packages", "database"))
}

function packageRoot(packageName, root) {
  return join(root, "packages", packageName)
}

function moduleKind(specifier, sourcePath, root, compilerOptions, resolutionHost) {
  if (specifier === DATABASE_PACKAGE || specifier.startsWith(`${DATABASE_PACKAGE}/`)) {
    return QUERY_ENTRYPOINT.test(specifier) ? "query-entrypoint" : "database-package"
  }

  if (specifier === "drizzle-orm" || specifier.startsWith("drizzle-orm/")) return "drizzle-driver"
  if (specifier === "postgres" || specifier.startsWith("postgres/")) {
    // Neon provisioning uses postgres-js against customer-managed databases. This exact
    // module is outside the Deesse application database boundary.
    if (normalized(relative(root, sourcePath)) === "packages/core/src/managed-databases/neon.ts") return "external-database-driver"
    return "database-driver"
  }

  const relativePath = resolve(dirname(sourcePath), specifier)
  if (isDatabasePath(relativePath, root)) return "database-package"
  if (normalized(specifier).startsWith("packages/database/")) return "database-package"

  if (compilerOptions) {
    const resolved = ts.resolveModuleName(specifier, sourcePath, compilerOptions, resolutionHost).resolvedModule?.resolvedFileName
    if (resolved && isDatabasePath(resolved, root)) return "database-package"
  }

  return null
}

function importBindingsAllowed(node) {
  const clause = node.importClause
  if (!clause || clause.name || !clause.namedBindings || !ts.isNamedImports(clause.namedBindings)) return false
  return clause.namedBindings.elements.length > 0
}

function violationForModule({ kind, packageName, node, sourcePath, moduleName }) {
  if (!kind || kind === "external-database-driver") return null
  if (packageName === "api") return `${sourcePath}: API runtime cannot import ${moduleName}`
  if (kind === "query-entrypoint" && ts.isImportDeclaration(node) && importBindingsAllowed(node)) return null
  return `${sourcePath}: Core may import only named query entrypoints, found ${moduleName}`
}

export function inspectSource(sourceText, sourcePath, packageName, options = {}) {
  const root = resolve(options.root ?? ROOT)
  const absoluteSourcePath = resolve(root, sourcePath)
  const normalizedPath = normalized(relative(root, absoluteSourcePath))
  const scriptKind = /\.[jt]sx$/.test(absoluteSourcePath) ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const sourceFile = ts.createSourceFile(absoluteSourcePath, sourceText, ts.ScriptTarget.Latest, true, scriptKind)
  const resolutionHost = options.resolutionHost ?? ts.sys
  const compilerOptions = options.compilerOptions
  const findings = []

  function inspect(moduleNode, moduleName, declarationNode) {
    const kind = moduleKind(moduleName, absoluteSourcePath, root, compilerOptions, resolutionHost)
    const finding = violationForModule({ kind, packageName, node: declarationNode, sourcePath: normalizedPath, moduleName })
    if (finding) {
      const { line } = sourceFile.getLineAndCharacterOfPosition(moduleNode.getStart(sourceFile))
      findings.push(`${finding}:${line + 1}`)
    }
  }

  function visit(node) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteralLike(node.moduleSpecifier)) {
      inspect(node.moduleSpecifier, node.moduleSpecifier.text, node)
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)) {
      inspect(node.moduleSpecifier, node.moduleSpecifier.text, node)
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteralLike(node.argument.literal)) {
      inspect(node.argument.literal, node.argument.literal.text, node)
    } else if (ts.isCallExpression(node)) {
      const isDynamicImport = node.expression.kind === ts.SyntaxKind.ImportKeyword
      const isRequire = ts.isIdentifier(node.expression) && node.expression.text === "require"
      if ((isDynamicImport || isRequire) && node.arguments.length > 0 && ts.isStringLiteralLike(node.arguments[0])) {
        inspect(node.arguments[0], node.arguments[0].text, node)
      }
    } else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference) && node.moduleReference.expression && ts.isStringLiteralLike(node.moduleReference.expression)) {
      inspect(node.moduleReference.expression, node.moduleReference.expression.text, node)
    }
    ts.forEachChild(node, visit)
  }

  visit(sourceFile)
  return findings
}

async function sourceFiles(directory) {
  let entries
  try {
    entries = await readdir(directory, { withFileTypes: true })
  } catch {
    return []
  }

  const files = []
  for (const entry of entries) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) {
      if (!IGNORED_DIRECTORIES.has(entry.name)) files.push(...(await sourceFiles(path)))
    } else if (entry.isFile() && SOURCE_EXTENSIONS.has(extname(entry.name))) {
      files.push(path)
    }
  }
  return files
}

async function compilerOptionsFor(packageName) {
  const configPath = join(packageRoot(packageName, ROOT), "tsconfig.json")
  const config = ts.readConfigFile(configPath, ts.sys.readFile)
  if (config.error) return {}
  return ts.parseJsonConfigFileContent(config.config, ts.sys, dirname(configPath), undefined, configPath).options
}

async function scanPackage(packageName) {
  const directory = join(packageRoot(packageName, ROOT), "src")
  const options = await compilerOptionsFor(packageName)
  const compilerOptions = { ...options, moduleResolution: options.moduleResolution ?? ts.ModuleResolutionKind.Bundler }
  const findings = []
  for (const file of await sourceFiles(directory)) {
    const source = await readFile(file, "utf8")
    findings.push(...inspectSource(source, file, packageName, { root: ROOT, compilerOptions }))
  }
  return findings
}

async function main() {
  const packageFindings = await Promise.all(PACKAGES.map(async (name) => [name, await scanPackage(name)]))
  const findings = packageFindings.flatMap(([, entries]) => entries)
  if (findings.length) {
    console.error(`Core/API application database boundary violations: ${findings.length}`)
    for (const finding of findings) console.error(`  ${finding}`)
    for (const [name, entries] of packageFindings) console.error(`  ${name}: ${entries.length}`)
    process.exitCode = 1
    return
  }

  console.log("Core imports named database query entrypoints only; API has no database workspace access.")
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
