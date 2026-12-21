import { readFile } from "node:fs/promises"
import { dirname, join, relative, resolve, sep } from "node:path"
import { lstat } from "node:fs/promises"
import picomatch from "picomatch"
import * as crossSpawn from "cross-spawn"
import { fromAsyncThrowable } from "@deessejs/fp"

type WorkspacePackage = { name: string; path: string }

export type PnpmWorkspace = {
  root: string
  packages: WorkspacePackage[]
  includes: string[]
  excludes: string[]
}

export async function findPnpmWorkspace(start: string): Promise<string | null> {
  let current = resolve(start)
  while (true) {
    const config = await fromAsyncThrowable(() =>
      lstat(join(current, "pnpm-workspace.yaml"))
    )
    if (config.isOk()) return current
    const parent = dirname(current)
    if (parent === current) return null
    current = parent
  }
}

export async function readPnpmWorkspace(root: string): Promise<PnpmWorkspace> {
  const contents = await readFile(join(root, "pnpm-workspace.yaml"), "utf8")
  const patterns = parsePnpmWorkspacePatterns(contents)
  const packages = await listWorkspacePackages(root)
  return {
    root,
    packages,
    includes: patterns.filter((pattern) => !pattern.startsWith("!")),
    excludes: patterns
      .filter((pattern) => pattern.startsWith("!"))
      .map((pattern) => pattern.slice(1)),
  }
}

export function isWorkspacePackagePath(
  workspace: Pick<PnpmWorkspace, "includes" | "excludes">,
  packagePath: string
): boolean {
  const matches = (patterns: string[]) =>
    patterns.some((pattern) => picomatch(pattern, { dot: true })(packagePath))
  return matches(workspace.includes) && !matches(workspace.excludes)
}

export function parsePnpmWorkspacePatterns(source: string): string[] {
  const lines = source.split(/\r?\n/)
  const packagesLine = lines.findIndex((line) => line.startsWith("packages:"))
  if (packagesLine < 0) throw new Error("pnpm-workspace.yaml has no packages field.")
  return parseWorkspacePatternsSection(lines, packagesLine)
}

function parseWorkspacePatternsSection(
  lines: string[],
  packagesLine: number
): string[] {
  const header = stripYamlComment(lines[packagesLine] ?? "").trim()
  const value = header.slice("packages:".length).trim()
  const inline = value.startsWith("[") && value.endsWith("]") ? value : undefined
  if (inline) return parseInlinePatterns(inline)
  if (value.length > 0)
    throw new Error("pnpm-workspace.yaml packages must be a list of path patterns.")

  const patterns: string[] = []
  for (let index = packagesLine + 1; index < lines.length; index += 1) {
    const pattern = parseWorkspacePattern(lines[index] ?? "")
    if (pattern === null) break
    if (pattern === undefined) continue
    patterns.push(pattern)
  }
  if (patterns.length === 0)
    throw new Error("pnpm-workspace.yaml packages must contain path patterns.")
  return patterns
}

function parseWorkspacePattern(line: string): string | null | undefined {
  const trimmed = line.trimStart()
  if (!trimmed || trimmed.startsWith("#")) return undefined
  if (!trimmed.startsWith("-")) return null
  const item = trimmed.slice(1).trim()
  if (item.length === 0)
    throw new Error("pnpm-workspace.yaml contains an empty package pattern.")
  return parsePatternScalar(stripYamlComment(item))
}

function parseInlinePatterns(value: string): string[] {
  const body = value.slice(1, -1)
  const patterns = body
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map(parsePatternScalar)
  if (patterns.length === 0)
    throw new Error("pnpm-workspace.yaml packages must contain path patterns.")
  return patterns
}

function stripYamlComment(value: string): string {
  let quote: "'" | '"' | undefined
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index]
    if ((char === "'" || char === '"') && value[index - 1] !== "\\") {
      quote = quote === char ? undefined : (char as "'" | '"')
    }
    if (char === "#" && quote === undefined && (index === 0 || /\s/.test(value[index - 1] ?? "")))
      return value.slice(0, index).trimEnd()
  }
  return value
}

function parsePatternScalar(value: string): string {
  const trimmed = value.trim()
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    const parsed: unknown = JSON.parse(trimmed)
    if (typeof parsed !== "string") throw new Error("Invalid workspace pattern.")
    return parsed
  }
  if (trimmed.startsWith("'") && trimmed.endsWith("'"))
    return trimmed.slice(1, -1).replaceAll("''", "'")
  if (/[:\x5B\]{}&,*!|>'"%@`]/.test(trimmed))
    throw new Error(`Unsupported unquoted workspace pattern: ${trimmed}`)
  return trimmed
}

async function listWorkspacePackages(root: string): Promise<WorkspacePackage[]> {
  const output = await new Promise<string>((resolveOutput, reject) => {
    const child = crossSpawn.spawn(
      "pnpm",
      ["--dir", root, "list", "--recursive", "--depth", "-1", "--json"],
      { stdio: ["ignore", "pipe", "pipe"], shell: false }
    )
    let stdout = ""
    let stderr = ""
    child.stdout?.setEncoding("utf8").on("data", (chunk: string) => {
      stdout += chunk
    })
    child.stderr?.setEncoding("utf8").on("data", (chunk: string) => {
      stderr += chunk
    })
    child.on("error", reject)
    child.on("exit", (code) => {
      if (code !== 0)
        reject(new Error(`pnpm could not inspect workspace packages: ${stderr.trim()}`))
      else resolveOutput(stdout)
    })
  })
  const parsed: unknown = JSON.parse(output)
  if (!Array.isArray(parsed))
    throw new Error("pnpm returned an invalid workspace package list.")
  return parsed.flatMap((item) => {
    const pkg = parseWorkspacePackage(item)
    return pkg ? [pkg] : []
  })
}

function parseWorkspacePackage(item: unknown): WorkspacePackage | null {
  if (typeof item !== "object" || item === null) return null
  if (!("name" in item) || typeof item.name !== "string") return null
  if (!("path" in item) || typeof item.path !== "string") return null
  return { name: item.name, path: item.path }
}

function isOutsideWorkspaceRoot(root: string, candidate: string): boolean {
  const path = relative(root, candidate)
  return path === ".." || path.startsWith(`..${sep}`)
}

export function validateWorkspaceAppDestination(
  workspace: PnpmWorkspace,
  appRoot: string,
  appName: string
): string {
  if (!/^[a-z][a-z0-9-]{0,62}$/.test(appName))
    throw new Error("App name must start with a lowercase letter and contain only lowercase letters, numbers, and hyphens.")
  if (appName === "node_modules")
    throw new Error('"node_modules" is reserved and cannot be an app name.')
  const relativePath = `${appRoot}/${appName}`
  if (!isWorkspacePackagePath(workspace, relativePath))
    throw new Error(`Workspace patterns do not include ${relativePath}.`)
  const absolutePath = resolve(workspace.root, relativePath)
  if (isOutsideWorkspaceRoot(workspace.root, absolutePath))
    throw new Error("Workspace app destination must stay inside the workspace root.")
  const duplicate = workspace.packages.find((pkg) => pkg.name === appName)
  if (duplicate)
    throw new Error(`Workspace package name "${appName}" already exists at ${relative(workspace.root, duplicate.path)}.`)
  return absolutePath
}
