import { createHash } from "node:crypto"
import { readFileSync, readdirSync } from "node:fs"
import { basename, join } from "node:path"
import { execFileSync } from "node:child_process"

const packages = new Map([
  ["@deessejs/cli", "apps/cli"],
  ["@deessejs/ui", "apps/ui"],
  ["deesse", "apps/deesse"],
  ["@deessejs/drizzle-adapter", "apps/deesse-drizzle-adapter"],
])

function fail(message) {
  console.error(`::error::${message}`)
  process.exit(1)
}

const directory = process.argv[2]
const expectedSource = process.argv[3]
if (!directory || !/^[0-9a-f]{40,64}$/.test(expectedSource ?? "")) {
  fail("Usage: node scripts/verify-release-artifacts.mjs <directory> <source-sha>")
}
const files = readdirSync(directory).filter((file) => file.endsWith(".tgz"))
if (!files.length) fail("No package tarballs were supplied.")
const found = new Map()
for (const file of files) {
  const path = join(directory, file)
  const manifest = JSON.parse(execFileSync("tar", ["-xzOf", path, "package/package.json"], { encoding: "utf8" }))
  const fileSet = new Set(execFileSync("tar", ["-tzf", path], { encoding: "utf8" }).split(/\r?\n/).filter(Boolean))
  if (!packages.has(manifest.name)) fail(`Package ${manifest.name} is outside the publication allowlist.`)
  if (found.has(manifest.name)) fail(`Duplicate artifact for ${manifest.name}.`)
  const expectedFilename = `${manifest.name.replace(/^@/, "").replace("/", "-")}-${manifest.version}.tgz`
  if (basename(file) !== expectedFilename) {
    fail(`Artifact filename does not match ${manifest.name}@${manifest.version}.`)
  }
  const entrypoints = [manifest.main, manifest.module, manifest.types, ...Object.values(manifest.bin ?? {})]
  const collectExportPaths = (value) => {
    if (typeof value === "string" && value.startsWith("./")) entrypoints.push(value)
    else if (value && typeof value === "object") Object.values(value).forEach(collectExportPaths)
  }
  collectExportPaths(manifest.exports)
  for (const entrypoint of entrypoints.filter(Boolean)) {
    const tarPath = `package/${entrypoint.replace(/^\.\//, "")}`
    if (!fileSet.has(tarPath)) fail(`${manifest.name}@${manifest.version} is missing declared package entrypoint ${tarPath}.`)
  }
  if ([...Object.values(manifest.dependencies ?? {}), ...Object.values(manifest.optionalDependencies ?? {}), ...Object.values(manifest.peerDependencies ?? {})].some((range) => /^(workspace:|catalog:)/.test(range))) {
    fail(`${manifest.name}@${manifest.version} contains an unresolved pnpm protocol.`)
  }
  const bundledNames = manifest.bundleDependencies ?? manifest.bundledDependencies ?? []
  if (bundledNames !== true && (!Array.isArray(bundledNames) || bundledNames.some((name) => typeof name !== "string"))) {
    fail(`${manifest.name}@${manifest.version} has an invalid bundled dependency list.`)
  }
  const declaredDependencies = {
    ...manifest.dependencies,
    ...manifest.optionalDependencies,
    ...manifest.peerDependencies,
  }
  const bundled = bundledNames === true ? Object.keys(manifest.dependencies ?? {}) : bundledNames
  for (const name of bundled) {
    if (!Object.hasOwn(declaredDependencies, name)) {
      fail(`${manifest.name}@${manifest.version} bundles undeclared dependency ${name}.`)
    }
    const bundledManifestPath = `package/node_modules/${name}/package.json`
    if (!fileSet.has(bundledManifestPath)) {
      fail(`${manifest.name}@${manifest.version} is missing bundled dependency manifest ${bundledManifestPath}.`)
    }
    const bundledManifest = JSON.parse(execFileSync("tar", ["-xzOf", path, bundledManifestPath], { encoding: "utf8" }))
    if (manifest.version.includes("-") === false && bundledManifest.version.includes("-")) {
      fail(`Stable ${manifest.name} bundles canary ${name}@${bundledManifest.version}.`)
    }
  }
  const integrity = `sha512-${createHash("sha512").update(readFileSync(path)).digest("base64")}`
  found.set(manifest.name, {
    name: manifest.name,
    version: manifest.version,
    file,
    integrity,
    dependencies: {
      ...manifest.dependencies,
      ...manifest.optionalDependencies,
      ...manifest.peerDependencies,
    },
    optionalDependencies: [
      ...Object.keys(manifest.optionalDependencies ?? {}),
      ...Object.entries(manifest.peerDependenciesMeta ?? {})
        .filter(([, metadata]) => metadata?.optional === true)
        .map(([name]) => name),
    ],
    bundledDependencies: bundled,
    manifest,
  })
}
const records = [...found.values()].sort((left, right) => {
  if (left.name < right.name) return -1
  if (left.name > right.name) return 1
  return 0
})
for (const item of records) {
  const prerelease = item.version.includes("-")
  for (const [section, dependencies] of Object.entries({ dependencies: item.manifest.dependencies, optionalDependencies: item.manifest.optionalDependencies, peerDependencies: item.manifest.peerDependencies })) {
    for (const [name, range] of Object.entries(dependencies ?? {})) {
      const target = found.get(name)
      if (target?.version.includes("-") && !prerelease && range.includes("-")) {
        fail(`Stable ${item.name} depends on canary ${name}@${target.version} in ${section}.`)
      }
      if (packages.has(name) && !prerelease && range.includes("-")) {
        fail(`Stable ${item.name} declares prerelease range ${range} for ${name} in ${section}.`)
      }
      if (/^(workspace:|catalog:)/.test(range)) fail(`${item.name} has unresolved ${section} range for ${name}.`)
    }
  }
}
const sourceSha = expectedSource
process.stdout.write(`${JSON.stringify({ sourceSha, artifacts: records.map(({ name, version, file, integrity, dependencies, optionalDependencies, bundledDependencies }) => ({ name, version, file, integrity, dependencies, optionalDependencies, bundledDependencies })) }, null, 2)}\n`)
