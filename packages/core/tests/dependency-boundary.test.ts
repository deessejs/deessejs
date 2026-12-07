import { existsSync, readdirSync, readFileSync } from "node:fs"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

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
      .filter((file) => readFileSync(file, "utf8").includes("@workspace/api"))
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
