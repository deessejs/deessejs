import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, readFileSync } from "node:fs"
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

function outputFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return outputFiles(path)
    return OUTPUT_EXTENSIONS.some((extension) => entry.name.endsWith(extension))
      ? [path]
      : []
  })
}

// A workspace is packed when its entry points at emitted output in dist/.
// Next.js apps have no such entry and are checked by their own build.
function isPackedWorkspace(workspace) {
  const manifest = JSON.parse(
    readFileSync(join(REPO_ROOT, workspace, "package.json"), "utf8")
  )
  return JSON.stringify([manifest.main, manifest.exports]).includes("./dist/")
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
  }
  if (failures.length > 0) {
    console.error(failures.join("\n"))
    process.exitCode = 1
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main()
