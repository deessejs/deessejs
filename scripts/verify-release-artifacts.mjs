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
  if (!packages.has(manifest.name)) fail(`Package ${manifest.name} is outside the publication allowlist.`)
  if (found.has(manifest.name)) fail(`Duplicate artifact for ${manifest.name}.`)
  const expectedFilename = `${manifest.name.replace(/^@/, "").replace("/", "-")}-${manifest.version}.tgz`
  if (basename(file) !== expectedFilename) {
    fail(`Artifact filename does not match ${manifest.name}@${manifest.version}.`)
  }
  if ([...Object.values(manifest.dependencies ?? {}), ...Object.values(manifest.optionalDependencies ?? {}), ...Object.values(manifest.peerDependencies ?? {})].some((range) => /^(workspace:|catalog:)/.test(range))) {
    fail(`${manifest.name}@${manifest.version} contains an unresolved pnpm protocol.`)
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
    manifest,
  })
}
const records = [...found.values()]
for (const item of records) {
  const prerelease = item.version.includes("-")
  for (const [section, dependencies] of Object.entries({ dependencies: item.manifest.dependencies, optionalDependencies: item.manifest.optionalDependencies, peerDependencies: item.manifest.peerDependencies })) {
    for (const [name, range] of Object.entries(dependencies ?? {})) {
      const target = found.get(name)
      if (target?.version.includes("-") && !prerelease) fail(`Stable ${item.name} depends on canary ${name}@${target.version} in ${section}.`)
      if (packages.has(name) && !prerelease && range.includes("-")) {
        fail(`Stable ${item.name} declares prerelease range ${range} for ${name} in ${section}.`)
      }
      if (/^(workspace:|catalog:)/.test(range)) fail(`${item.name} has unresolved ${section} range for ${name}.`)
    }
  }
}
const sourceSha = expectedSource
process.stdout.write(`${JSON.stringify({ sourceSha, artifacts: records.map(({ name, version, file, integrity, dependencies }) => ({ name, version, file, integrity, dependencies })) }, null, 2)}\n`)
