import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, relative } from "node:path"
import { pathToFileURL } from "node:url"
import { REPO_ROOT, SOURCE_ALIAS_WORKSPACES } from "./oxlint/source-alias.mjs"

// Emitted JavaScript and declarations. Source `.ts` files shipped beside them
// are not consumed at runtime, so they are not scanned.
const OUTPUT_EXTENSIONS = [".js", ".mjs", ".cjs", ".d.ts", ".d.mts", ".d.cts"]

// A module specifier that starts with the `@/` alias: `from "@/x"`,
// `import "@/x"`, `import("@/x")`, `require("@/x")`, `import type` included.
const ALIAS_SPECIFIER = /\b(?:from|import|require)\s*\(?\s*["'`]@\//

export function findAliasSpecifiers(text) {
  const matches = []
  text.split("\n").forEach((line, index) => {
    if (ALIAS_SPECIFIER.test(line)) matches.push({ line: index + 1, text: line.trim() })
  })
  return matches
}

// A consumer installs every peer the package declares, required or optional, at
// the range the package names. Otherwise npm resolves a required peer on its own
// and can pick a version outside that range.
export function packedConsumerManifest(manifest) {
  const peers = manifest.peerDependencies ?? {}
  return {
    name: "packed-consumer",
    private: true,
    type: "module",
    ...(Object.keys(peers).length > 0 ? { dependencies: peers } : {}),
  }
}

function outputFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return outputFiles(path)
    return OUTPUT_EXTENSIONS.some((extension) => entry.name.endsWith(extension))
      ? [path]
      : []
  })
}

function readManifest(workspace) {
  return JSON.parse(readFileSync(join(REPO_ROOT, workspace, "package.json"), "utf8"))
}

// A workspace is packed when its entry points at emitted output in dist/.
// Next.js apps have no such entry and are checked by their own build.
function isPackedWorkspace(workspace) {
  const manifest = readManifest(workspace)
  return JSON.stringify([manifest.main, manifest.exports, manifest.bin]).includes("./dist/")
}

// `pnpm pack` rewrites `catalog:` ranges into concrete versions, so the consumer
// takes its optional peers from the packed manifest rather than the source one.
function packedManifest(tarball) {
  return JSON.parse(execFileSync("tar", ["-xOzf", tarball, "package/package.json"], { encoding: "utf8" }))
}

// Installs the tarballs into a fresh directory outside the repository, then
// imports every export and runs every bin. The first tarball is the workspace
// itself; the others are the packed workspaces it requires as peers, so npm
// never fetches a registry copy in their place. Wildcard exports cannot be listed
// statically, so they fail the check instead of being skipped.
export function installAndImportTarball(workspace, tarballs) {
  const manifest = readManifest(workspace)
  const wildcards = Object.keys(manifest.exports ?? {}).filter((key) => key.includes("*"))
  if (wildcards.length > 0) {
    throw new Error(`${workspace}: wildcard exports need an explicit consumer entry: ${wildcards.join(", ")}`)
  }
  // A consumer declares the peers of every package it installs, not only of the
  // workspace under test. Without the closure's peers, npm resolves a required
  // peer such as postgres for the Drizzle adapter on its own, outside its range.
  const peers = Object.assign({}, ...tarballs.map((item) => packedManifest(item).peerDependencies ?? {}))
  const consumer = mkdtempSync(join(tmpdir(), "packed-consumer-"))
  writeFileSync(join(consumer, "package.json"), JSON.stringify(packedConsumerManifest({ peerDependencies: peers })))
  execFileSync("npm", ["install", "--no-audit", "--no-fund", "--ignore-scripts", ...tarballs], {
    cwd: consumer,
    stdio: "inherit",
  })
  const entries = Object.keys(manifest.exports ?? {}).filter((key) => key !== "./package.json")
  for (const entry of entries) {
    const specifier = `${manifest.name}${entry.slice(1)}`
    // Non-JavaScript exports, such as a stylesheet, cannot be imported by Node.
    // They must still resolve to a file inside the installed package.
    const target = manifest.exports[entry]
    const file = typeof target === "string" ? target : (target.default ?? target.import)
    const statement = /\.(m|c)?js$/.test(file)
      ? `await import(${JSON.stringify(specifier)})`
      : `import.meta.resolve(${JSON.stringify(specifier)})`
    execFileSync("node", ["--input-type=module", "-e", statement], {
      cwd: consumer,
      stdio: "inherit",
    })
  }
  const bins = typeof manifest.bin === "string" ? [manifest.name] : Object.keys(manifest.bin ?? {})
  for (const bin of bins) {
    execFileSync(join(consumer, "node_modules", ".bin", bin), ["--help"], { cwd: consumer, stdio: "inherit" })
  }
  return { imported: entries.length }
}

export function scanPackedWorkspace(workspace, packDirectory) {
  const tarballs = readdirSync(packDirectory).filter((name) => name.endsWith(".tgz"))
  if (tarballs.length !== 1) {
    throw new Error(`${workspace}: expected one tarball, found ${tarballs.length}`)
  }
  const extracted = join(packDirectory, "extracted")
  mkdirSync(extracted)
  execFileSync("tar", ["-xzf", join(packDirectory, tarballs[0]), "-C", extracted])
  const files = outputFiles(join(extracted, "package"))
  if (files.length === 0) {
    throw new Error(`${workspace}: packed tarball contains no emitted output`)
  }
  return files.flatMap((file) =>
    findAliasSpecifiers(readFileSync(file, "utf8")).map((match) => ({
      file: relative(extracted, file),
      ...match,
    }))
  )
}

// The tarballs a consumer of `entry` installs: the entry itself and, transitively,
// every packed workspace package it depends on or peers with. Workspace packages
// are private or unpublished in their own right, so they are always taken from
// their tarballs. A workspace package without packed output cannot be installed,
// and the check fails on it instead of letting npm look it up on the registry.
export function requiredTarballs(entry, packedByName, workspaceNames) {
  const required = new Map([[entry.name, entry]])
  const queue = [entry]
  while (queue.length > 0) {
    const current = queue.shift()
    for (const name of Object.keys({ ...current.manifest.dependencies, ...current.manifest.peerDependencies })) {
      if (required.has(name)) continue
      const dependency = packedByName.get(name)
      if (dependency) {
        required.set(name, dependency)
        queue.push(dependency)
      } else if (workspaceNames.has(name)) {
        throw new Error(`${current.name}: workspace package ${name} has no packed output`)
      }
    }
  }
  return [...required.values()].map((item) => item.tarball)
}

function main() {
  const failures = []
  const packed = []
  for (const workspace of Object.keys(SOURCE_ALIAS_WORKSPACES)) {
    if (!isPackedWorkspace(workspace)) {
      console.log(`${workspace}: not packed (no dist entry point), skipped`)
      continue
    }
    const packDirectory = mkdtempSync(join(tmpdir(), "alias-free-"))
    execFileSync("pnpm", ["pack", "--pack-destination", packDirectory], {
      cwd: join(REPO_ROOT, workspace),
      stdio: "inherit",
    })
    const matches = scanPackedWorkspace(workspace, packDirectory)
    console.log(`${workspace}: ${matches.length} alias specifiers in packed output`)
    for (const match of matches) {
      failures.push(`${workspace}: ${match.file}:${match.line}: ${match.text}`)
    }
    const tarball = readdirSync(packDirectory).find((name) => name.endsWith(".tgz"))
    const manifest = readManifest(workspace)
    packed.push({ workspace, name: manifest.name, manifest, tarball: join(packDirectory, tarball) })
  }
  const packedByName = new Map(packed.map((item) => [item.name, item]))
  const workspaceNames = new Set(Object.keys(SOURCE_ALIAS_WORKSPACES).map((workspace) => readManifest(workspace).name))
  for (const entry of packed) {
    const tarballs = requiredTarballs(entry, packedByName, workspaceNames)
    const { imported } = installAndImportTarball(entry.workspace, tarballs)
    console.log(`${entry.workspace}: installed outside the repo and imported ${imported} entry points`)
  }
  if (failures.length > 0) {
    console.error(failures.join("\n"))
    process.exitCode = 1
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main()
