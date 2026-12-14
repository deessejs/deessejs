import { readdir, readFile, writeFile } from "node:fs/promises"
import { dirname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"

const repoRoot = fileURLToPath(new URL("../", import.meta.url))
const [workspace] = process.argv.slice(2)
if (!workspace || workspace.includes("..")) {
  throw new Error("Pass a workspace path below the repository root")
}

const outputRoot = join(repoRoot, workspace, "dist")
const outputExtensions = [".js", ".mjs", ".cjs", ".d.ts", ".d.mts", ".d.cts"]
const aliasSpecifier = /(["'])@\/([^"'\n]+)\1/g

async function outputFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) return outputFiles(path)
      return outputExtensions.some((extension) => entry.name.endsWith(extension))
        ? [path]
        : []
    })
  )
  return nested.flat()
}

for (const file of await outputFiles(outputRoot)) {
  const source = await readFile(file, "utf8")
  const rewritten = source.replace(aliasSpecifier, (_match, quote, specifier) => {
    const target = join(outputRoot, specifier)
    let path = relative(dirname(file), target).split(sep).join("/")
    if (!path.startsWith(".")) path = `./${path}`
    return `${quote}${path}${quote}`
  })
  if (rewritten !== source) await writeFile(file, rewritten)
}

console.log(`Rewrote source aliases in ${resolve(outputRoot)}`)
