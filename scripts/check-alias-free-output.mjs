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

export function packedConsumerManifest(manifest) {
  const optionalPeers = Object.fromEntries(
    Object.entries(manifest.peerDependenciesMeta ?? {})
      .filter(([, metadata]) => metadata.optional)
      .map(([name]) => {
        const version = manifest.peerDependencies?.[name]
        if (!version) throw new Error(`${manifest.name}: optional peer ${name} has no peer dependency version`)
        return [name, version]
      })
  )
  return {
    name: "packed-consumer",
    private: true,
    type: "module",
    ...(Object.keys(optionalPeers).length > 0 ? { dependencies: optionalPeers } : {}),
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
  const [tarball] = tarballs
  const manifest = readManifest(workspace)
  const wildcards = Object.keys(manifest.exports ?? {}).filter((key) => key.includes("*"))
  if (wildcards.length > 0) {
    throw new Error(`${workspace}: wildcard exports need an explicit consumer entry: ${wildcards.join(", ")}`)
  }
  const consumer = mkdtempSync(join(tmpdir(), "packed-consumer-"))
  writeFileSync(join(consumer, "package.json"), JSON.stringify(packedConsumerManifest(packedManifest(tarball))))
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
    packed.push({ workspace, name: readManifest(workspace).name, tarball: join(packDirectory, tarball) })
  }
  for (const { workspace, tarball } of packed) {
    const peers = Object.keys(readManifest(workspace).peerDependencies ?? {})
    const siblings = packed
      .filter((other) => other.workspace !== workspace && peers.includes(other.name))
      .map((other) => other.tarball)
    const { imported } = installAndImportTarball(workspace, [tarball, ...siblings])
    console.log(`${workspace}: installed outside the repo and imported ${imported} entry points`)
  }
  if (failures.length > 0) {
    console.error(failures.join("\n"))
    process.exitCode = 1
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main()
