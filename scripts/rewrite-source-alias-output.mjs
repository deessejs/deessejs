import { existsSync } from "node:fs"
import { readdir, readFile, writeFile } from "node:fs/promises"
import { dirname, extname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const outputExtensions = [".js", ".mjs", ".cjs", ".d.ts", ".d.mts", ".d.cts"]

// Only module specifier positions are rewritten: `from` clauses (import, export
// and `export type`), side-effect imports, `import()` (including
// `typeof import()` in types), `require()` in CommonJS output, and vi module
// helpers. Other quoted strings that happen to start with `@/` are left untouched.
const SPECIFIER_CONTEXTS = [
  String.raw`\bfrom\s*`,
  String.raw`\bimport\s*\(\s*`,
  String.raw`\bimport\s+`,
  String.raw`\brequire\s*\(\s*`,
  String.raw`\bvi\.(?:mock|doMock|unmock|doUnmock|importActual|importMock)\(\s*`,
]

const aliasPatterns = SPECIFIER_CONTEXTS.map(
  (context) => new RegExp(`(${context})(["'])@\\/([^"'\\n]+)\\2`, "g")
)

// Any module-position alias that survived the rewrite.
const remainingAlias = /\b(?:from|import)\s*\(?\s*["'`]@\//

// Node resolves an ESM relative specifier only as written, so an alias to a module
// without an extension gets the `.js` the emitted file has, or `/index.js` for a
// directory. The emitted files are the authority, so source files stay as they are.
function withEmittedExtension(target, path, emitted) {
  if (extname(target) !== "") return path
  if (emitted(`${target}.js`)) return `${path}.js`
  if (emitted(join(target, "index.js"))) return `${path}/index.js`
  return path
}

export function rewriteSourceAliases(source, file, outputRoot, emitted = existsSync) {
  return aliasPatterns.reduce(
    (text, pattern) =>
      text.replace(pattern, (_match, prefix, quote, specifier) => {
        const target = join(outputRoot, specifier)
        let path = relative(dirname(file), target)
        path = path.split(sep).join("/")
        if (!path.startsWith(".")) path = `./${path}`
        return `${prefix}${quote}${withEmittedExtension(target, path, emitted)}${quote}`
      }),
    source
  )
}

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

async function main() {
  const repoRoot = fileURLToPath(new URL("../", import.meta.url))
  const [workspace] = process.argv.slice(2)
  if (!workspace || workspace.includes("..")) {
    throw new Error("Pass a workspace path below the repository root")
  }

  const outputRoot = join(repoRoot, workspace, "dist")
  const failures = []
  for (const file of await outputFiles(outputRoot)) {
    const source = await readFile(file, "utf8")
    const rewritten = rewriteSourceAliases(source, file, outputRoot)
    if (rewritten !== source) await writeFile(file, rewritten)
    rewritten.split("\n").forEach((line, index) => {
      if (remainingAlias.test(line)) failures.push(`${file}:${index + 1}: ${line.trim()}`)
    })
  }
  if (failures.length > 0) {
    throw new Error(`Source alias left in emitted output:\n${failures.join("\n")}`)
  }

  console.log(`Rewrote source aliases in ${resolve(outputRoot)}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
