import { readFile } from "node:fs/promises"
import { relative, resolve, isAbsolute, sep } from "node:path"
import type { BlockDescriptorV1 } from "@workspace/registry/v1"
import { PackageManifestSchema, type AddWrite } from "@/utils/add-types.js"

type Integration = NonNullable<
  BlockDescriptorV1["install"]["integrations"]
>[number]
type Operation = Integration["operations"][number]
type CssImportOperation = Extract<Operation, { type: "addCssImport" }>

export async function planAddIntegrations(
  cwd: string,
  integrations: Integration[],
  writes: AddWrite[]
): Promise<void> {
  for (const group of groupIntegrations(integrations))
    await planIntegration(cwd, group.integration, group.operations, writes)
}

function groupIntegrations(integrations: Integration[]) {
  const grouped = new Map<
    string,
    { integration: Integration; operations: Operation[] }
  >()
  for (const integration of integrations) {
    const key = `${integration.target.packagePath}\0${integration.target.path}`
    const group = grouped.get(key)
    if (group) group.operations.push(...integration.operations)
    else
      grouped.set(key, { integration, operations: [...integration.operations] })
  }
  return [...grouped.values()]
}

async function planIntegration(
  cwd: string,
  integration: Integration,
  operations: Operation[],
  writes: AddWrite[]
): Promise<void> {
  const { packagePath, path: filePath } = integration.target
  const root = resolve(cwd, packagePath)
  assertInside(cwd, root, `Unsafe integration package path ${packagePath}.`)
  await validatePackage(resolve(root, "package.json"), packagePath)
  const path = resolve(root, filePath)
  assertInside(root, path, `Unsafe integration path ${filePath}.`)
  const before = await readTarget(path, cwd)
  const after = applyOperations(before, operations, relative(cwd, path))
  if (after !== before)
    writes.push(buildIntegrationWrite(path, before, after, operations))
}

function applyOperations(
  source: string,
  operations: Operation[],
  target: string
): string {
  return operations.reduce(
    (contents, operation) => applyOperation(contents, operation, target),
    source
  )
}

function buildIntegrationWrite(
  path: string,
  before: string,
  after: string,
  operations: Operation[]
): AddWrite {
  return {
    path,
    previous: encode(before),
    contents: encode(after),
    operations: operations.map(describeOperation),
  }
}

function assertInside(root: string, path: string, message: string): void {
  const resolved = relative(root, path)
  if (
    resolved === ".." ||
    resolved.startsWith(`..${sep}`) ||
    isAbsolute(resolved)
  )
    throw new Error(message)
}

async function validatePackage(
  path: string,
  packagePath: string
): Promise<void> {
  const contents = await readFile(path, "utf8").catch(() => {
    throw new Error(
      `Existing package target ${packagePath} has no readable package.json.`
    )
  })
  PackageManifestSchema.parse(JSON.parse(contents))
}

async function readTarget(path: string, cwd: string): Promise<string> {
  try {
    return await readFile(path, "utf8")
  } catch {
    throw new Error(`Integration target ${relative(cwd, path)} does not exist.`)
  }
}

function describeOperation(operation: Operation): string {
  if (operation.type === "registerRuntimePlugin")
    return `register ${operation.exportName}() from ${operation.importPath}`
  if (operation.type === "mergeAdminPages")
    return `add Admin page ${operation.exportName} from ${operation.importPath}`
  return `import ${operation.importPath}`
}

function applyOperation(
  source: string,
  operation: Operation,
  target: string
): string {
  if (operation.type === "addCssImport")
    return addCssImport(source, operation, target)
  if (!/\.(?:[cm]?[jt]sx?)$/.test(target))
    throw new Error(
      `${operation.type} requires a JavaScript or TypeScript target.`
    )
  const withImport = addNamedImport(
    source,
    operation.importPath,
    operation.exportName
  )
  return operation.type === "registerRuntimePlugin"
    ? registerRuntimePlugin(withImport, operation.exportName, target)
    : mergeAdminPages(withImport, operation.exportName, target)
}

function addCssImport(
  source: string,
  operation: CssImportOperation,
  target: string
): string {
  if (!target.endsWith(".css"))
    throw new Error(`addCssImport requires a CSS target, received ${target}.`)
  const line = `@import "${operation.importPath}";`
  if (hasCssImport(source, operation.importPath)) return source
  const charset = /^\s*@charset\s+["'][^"']+["'];\s*/.exec(source)
  const insertionPoint = findCssImportInsertionPoint(
    source,
    charset?.[0].length ?? 0
  )
  return `${source.slice(0, insertionPoint)}${line}\n${source.slice(insertionPoint)}`
}

function findCssImportInsertionPoint(source: string, start: number): number {
  let position = start
  while (position < source.length) {
    const newline = source.indexOf("\n", position)
    const end = newline < 0 ? source.length : newline + 1
    const line = source.slice(position, newline < 0 ? end : newline).trim()
    if (!line || /^@import\s+["'][^"']+["'];?$/.test(line)) position = end
    else break
  }
  return position
}

function hasCssImport(source: string, importPath: string): boolean {
  const escaped = escapeRegExp(importPath)
  return new RegExp(`^\\s*@import\\s+["']${escaped}["'];?\\s*$`, "m").test(
    source
  )
}

function addNamedImport(
  source: string,
  importPath: string,
  exportName: string
): string {
  const escaped = escapeRegExp(importPath)
  const existing = new RegExp(
    `import\\s*\\{([^}]*)\\}\\s*from\\s*["']${escaped}["']`
  ).exec(source)
  if (existing) return mergeNamedImport(source, existing, exportName)
  if (
    new RegExp(`import\\s+[^;\\n]*\\sfrom\\s*["']${escaped}["']`).test(source)
  )
    throw new Error(`Conflicting import from ${importPath}.`)
  return insertImport(source, `import { ${exportName} } from "${importPath}"`)
}

function mergeNamedImport(
  source: string,
  match: RegExpExecArray,
  exportName: string
): string {
  const names = (match[1] ?? "").split(",").map(parseImportedName)
  const matching = names.find((name) => name.imported === exportName)
  if (matching) {
    if (matching.local !== exportName)
      throw new Error(`Conflicting local import name for ${exportName}.`)
    return source
  }
  return source.replace(
    match[0],
    match[0].replace(match[1] ?? "", `${match[1] ?? ""}, ${exportName}`)
  )
}

function parseImportedName(value: string): { imported: string; local: string } {
  const [imported = "", local = imported] = value.trim().split(" as ")
  return { imported, local }
}

function insertImport(source: string, statement: string): string {
  const imports = [...source.matchAll(/^import .*$/gm)]
  const last = imports.at(-1)
  if (!last || last.index === undefined) return `${statement}\n${source}`
  const end = last.index + last[0].length
  return `${source.slice(0, end)}\n${statement}${source.slice(end)}`
}

function registerRuntimePlugin(
  source: string,
  exportName: string,
  target: string
): string {
  const arrays = findPluginArrays(source)
  if (arrays.length !== 1)
    throw new Error(`Cannot locate an unambiguous plugins array in ${target}.`)
  const plugins = arrays[0]
  if (!plugins)
    throw new Error(`Cannot locate an unambiguous plugins array in ${target}.`)
  const body = source.slice(plugins.open + 1, plugins.close)
  if (new RegExp(`\\b${escapeRegExp(exportName)}\\s*\\(`).test(body))
    return source
  const list = body.trim()
  const updated = `${list ? `${list}, ` : ""}${exportName}()`
  return (
    source.slice(0, plugins.open + 1) + updated + source.slice(plugins.close)
  )
}

function findPluginArrays(
  source: string
): Array<{ open: number; close: number }> {
  const declarations = /(?:\bplugins\s*:|\b(?:const|let)\s+plugins\s*=)\s*\[/g
  const matches: Array<{ open: number; close: number }> = []
  for (const match of source.matchAll(declarations)) {
    const open = (match.index ?? 0) + match[0].lastIndexOf("[")
    const close = source.indexOf("]", open + 1)
    const nested = source.indexOf("[", open + 1)
    if (close < 0 || (nested >= 0 && nested < close))
      throw new Error(
        "Plugins array uses a nested array that cannot be safely merged."
      )
    matches.push({ open, close })
  }
  return matches
}

function mergeAdminPages(
  source: string,
  exportName: string,
  target: string
): string {
  const call = /admin\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)/.exec(source)
  if (!call)
    throw new Error(
      `Cannot locate an unambiguous admin() registration in ${target}.`
    )
  const args = (call[1] ?? "").trim()
  if (!args) return source.replace(call[0], `admin({ pages: [${exportName}] })`)
  return appendAdminPage(source, call[0], args, exportName, target)
}

function appendAdminPage(
  source: string,
  call: string,
  args: string,
  name: string,
  target: string
): string {
  const pages = /pages\s*:\s*\[([^\]]*)\]/.exec(args)
  if (!pages)
    throw new Error(
      `admin() options in ${target} do not contain a simple pages array.`
    )
  const entries = pages[1] ?? ""
  if (entries.split(",").some((item) => item.trim() === name)) return source
  const updated = args.replace(
    pages[0],
    `pages: [${entries.trim()}${entries.trim() ? ", " : ""}${name}]`
  )
  return source.replace(call, `admin(${updated})`)
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function encode(contents: string): Uint8Array {
  return new TextEncoder().encode(contents)
}
