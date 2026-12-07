import { readdirSync, readFileSync } from "node:fs"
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

    const apiImport = /(?:from\s*|import\s*\()\s*["']@workspace\/api(?:\/|["'])/
    const violations = sourceFiles(sourceRoot)
      .filter((file) => apiImport.test(readFileSync(file, "utf8")))
      .map((file) => relative(packageRoot, file))

    expect(violations).toEqual([])
  })

  it("has no transitive workspace dependency path to the API package", () => {
    const manifests = new Map<string, { dependencies?: Record<string, string> }>()
    for (const entry of readdirSync(packagesRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const path = join(packagesRoot, entry.name, "package.json")
      try {
        const manifest = JSON.parse(readFileSync(path, "utf8")) as {
          name?: string
          dependencies?: Record<string, string>
        }
        if (!manifest.name?.startsWith("@workspace/")) continue
        manifests.set(
          manifest.name,
          manifest
        )
      } catch {
        // A package folder without a manifest is not a workspace dependency.
      }
    }

    const pending = ["@workspace/core"]
    const visited = new Set<string>()
    while (pending.length > 0) {
      const current = pending.pop()
      if (!current || visited.has(current)) continue
      visited.add(current)
      const dependencies = manifests.get(current)?.dependencies ?? {}
      for (const dependency of Object.keys(dependencies)) {
        if (dependency === "@workspace/api") {
          throw new Error(`Workspace dependency path reaches the API via ${current}`)
        }
        if (dependency.startsWith("@workspace/")) pending.push(dependency)
      }
    }
  })
})
