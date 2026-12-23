import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"

export function verifyPublishedDependencies(artifact, resolveRange = (name, range) => {
  execFileSync("npm", ["view", `${name}@${range}`, "version"], { stdio: "ignore" })
}) {
  const optionalDependencies = new Set(artifact.optionalDependencies ?? [])
  const bundledDependencies = new Set(artifact.bundledDependencies ?? [])
  for (const [dependency, range] of Object.entries(artifact.dependencies ?? {})) {
    try {
      resolveRange(dependency, range)
    } catch (error) {
      if (optionalDependencies.has(dependency) || bundledDependencies.has(dependency)) continue
      throw new Error(
        `Required published dependency ${dependency}@${range} is unavailable for ${artifact.name}@${artifact.version}.`,
        { cause: error },
      )
    }
  }
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  try {
    const [manifestPath, packageName] = process.argv.slice(2)
    if (!manifestPath || !packageName) throw new Error("Expected the artifact manifest path and package name.")
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"))
    const artifact = manifest.artifacts.find((item) => item.name === packageName)
    if (!artifact) throw new Error(`Package ${packageName} is missing from the artifact manifest.`)
    verifyPublishedDependencies(artifact)
  } catch (error) {
    console.error(`::error::${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}
