import { existsSync, readdirSync, readFileSync } from "node:fs"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import ts from "typescript"

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const sourceRoot = join(packageRoot, "src")
const packagesRoot = resolve(packageRoot, "..")

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return entry.isFile() && path.endsWith(".ts") ? [path] : []
  })
}

function importsApiPackage(source: string, fileName: string): boolean {
  const parsed = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true)
  const moduleSpecifiers: string[] = []
  const inspect = (node: ts.Node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)) {
      moduleSpecifiers.push(node.moduleSpecifier.text)
    }
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteralLike(node.argument.literal)) {
      moduleSpecifiers.push(node.argument.literal.text)
    }
    if (ts.isCallExpression(node) && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0]) && isModuleLoader(node.expression)) {
      moduleSpecifiers.push(node.arguments[0].text)
    }
    ts.forEachChild(node, inspect)
  }
  inspect(parsed)
  return moduleSpecifiers.includes("@workspace/api")
}

function isModuleLoader(expression: ts.Expression): boolean {
  return expression.kind === ts.SyntaxKind.ImportKeyword ||
    (ts.isIdentifier(expression) && expression.text === "require")
}

type WorkspaceManifest = {
  name?: string
  dependencies?: Record<string, string>
}

function readWorkspaceManifests(): Map<string, WorkspaceManifest> {
  const manifests = new Map<string, WorkspaceManifest>()
  const directories = readdirSync(packagesRoot, { withFileTypes: true })

  for (const directory of directories) {
    if (!directory.isDirectory()) continue
    const path = join(packagesRoot, directory.name, "package.json")
    if (!existsSync(path)) continue

    const manifest = JSON.parse(readFileSync(path, "utf8")) as WorkspaceManifest
    if (manifest.name?.startsWith("@workspace/")) {
      manifests.set(manifest.name, manifest)
    }
  }

  return manifests
}

function hasWorkspaceDependencyPath(
  current: string,
  target: string,
  manifests: Map<string, WorkspaceManifest>,
  visited = new Set<string>()
): boolean {
  if (current === target) return true
  if (visited.has(current)) return false
  visited.add(current)

  const dependencies = Object.keys(manifests.get(current)?.dependencies ?? {})
  return dependencies.some(
    (dependency) =>
      dependency.startsWith("@workspace/") &&
      hasWorkspaceDependencyPath(dependency, target, manifests, visited)
  )
}

describe("core dependency boundary", () => {
  it("detects module specifiers without treating comments as imports", () => {
    expect(importsApiPackage("// documentation mentions @workspace/api", "fixture.ts")).toBe(false)
    expect(importsApiPackage('import { api } from "@workspace/api"', "fixture.ts")).toBe(true)
  })

  it("does not import the API package", () => {
    const manifest = JSON.parse(readFileSync(join(packageRoot, "package.json"), "utf8")) as {
      dependencies?: Record<string, string>
      devDependencies?: Record<string, string>
      peerDependencies?: Record<string, string>
    }
    const dependencies = {
      ...manifest.dependencies,
      ...manifest.devDependencies,
      ...manifest.peerDependencies,
    }

    expect(dependencies).not.toHaveProperty("@workspace/api")

    const violations = sourceFiles(sourceRoot)
      .filter((file) => importsApiPackage(readFileSync(file, "utf8"), file))
      .map((file) => relative(packageRoot, file))

    expect(violations).toEqual([])
  })

  it("has no transitive workspace dependency path to the API package", () => {
    expect(
      hasWorkspaceDependencyPath(
        "@workspace/core",
        "@workspace/api",
        readWorkspaceManifests()
      )
    ).toBe(false)
  })
})
