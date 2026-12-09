import { readdir, readFile } from "node:fs/promises"
import { dirname, extname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import ts from "typescript"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const ORPC_ROOT = "packages/api/src/orpc"
const ALLOWED_DIRECTORY = `${ORPC_ROOT}/middleware`
const SOURCE_EXTENSIONS = new Set([".cjs", ".cts", ".js", ".jsx", ".mjs", ".mts", ".ts", ".tsx"])
const IGNORED_DIRECTORIES = new Set([".next", ".turbo", "coverage", "dist", "node_modules"])

// The AST check recognizes calls made through an import of the canonical oRPC
// base. The filename convention also catches extracted middleware modules
// that use a factory or are otherwise not recognizable from the call site.
// Route modules own local procedure composition, so they are intentionally
// outside this placement rule. Hono middleware and tests live outside src/orpc.

function normalized(path) {
  return path.split(sep).join("/")
}

function isWithin(path, parent) {
  const pathRelative = relative(parent, path)
  return pathRelative === "" || (!pathRelative.startsWith(`..${sep}`) && pathRelative !== "..")
}

function isRouteModule(sourcePath, orpcRoot) {
  return normalized(relative(orpcRoot, sourcePath)).startsWith("routes/")
}

function isBaseImport(specifier, sourcePath, root) {
  if (!specifier.startsWith(".")) return false
  const resolved = resolve(dirname(sourcePath), specifier).replace(/\.js$/, ".ts")
  return normalized(relative(root, resolved)) === `${ORPC_ROOT}/base.ts`
}

function hasOrpcProcedureMiddleware(sourceText, sourcePath, root) {
  const scriptKind = /\.[jt]sx$/.test(sourcePath) ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const sourceFile = ts.createSourceFile(sourcePath, sourceText, ts.ScriptTarget.Latest, true, scriptKind)
  const baseBindings = new Set()

  function collectBaseBindings(node) {
    if (
      ts.isImportDeclaration(node) &&
      ts.isStringLiteralLike(node.moduleSpecifier) &&
      isBaseImport(node.moduleSpecifier.text, sourcePath, root)
    ) {
      const bindings = node.importClause?.namedBindings
      if (bindings && ts.isNamedImports(bindings)) {
        for (const element of bindings.elements) {
          if ((element.propertyName?.text ?? element.name.text) === "base") {
            baseBindings.add(element.name.text)
          }
        }
      }
    }
    ts.forEachChild(node, collectBaseBindings)
  }

  function visit(node) {
    if (isBaseMiddlewareCall(node)) return true

    return ts.forEachChild(node, visit) === true
  }

  function isBaseMiddlewareCall(node) {
    if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return false

    const receiver = node.expression.expression
    const isBaseBinding = ts.isIdentifier(receiver) && baseBindings.has(receiver.text)
    const isMiddlewareMethod = ["middleware", "use"].includes(node.expression.name.text)

    return isBaseBinding && isMiddlewareMethod
  }

  collectBaseBindings(sourceFile)
  return visit(sourceFile)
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

export async function inspectOrpcMiddleware(root = ROOT) {
  const absoluteRoot = resolve(root)
  const orpcRoot = join(absoluteRoot, ORPC_ROOT)
  const allowedDirectory = join(absoluteRoot, ALLOWED_DIRECTORY)
  const findings = []

  for (const file of await sourceFiles(orpcRoot)) {
    if (isWithin(file, allowedDirectory)) continue

    const relativePath = normalized(relative(absoluteRoot, file))
    const namedAsMiddleware = /(?:^|[-_.])middleware(?:[-_.]|$)/i.test(file.split(sep).at(-1) ?? "")
    if (namedAsMiddleware) {
      findings.push(relativePath)
      continue
    }

    if (isRouteModule(file, orpcRoot)) continue

    const declaresMiddleware = hasOrpcProcedureMiddleware(await readFile(file, "utf8"), file, absoluteRoot)

    if (declaresMiddleware) findings.push(relativePath)
  }

  return findings.sort()
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const findings = await inspectOrpcMiddleware()
  if (findings.length) {
    console.error(`oRPC middleware modules must live in ${ALLOWED_DIRECTORY}/.`)
    console.error("Move middleware implementations there; route-local procedure composition belongs under routes/.")
    for (const path of findings) console.error(`Unexpected middleware module: ${path}`)
    process.exitCode = 1
  }
}
