import { dirname, extname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"

// Workspaces whose own modules are imported through the local `@/` alias.
// The value is the source root inside the workspace, `.` when the modules sit
// at the workspace root. A workspace belongs here only when its tooling resolves
// `@/` itself: the tsconfig paths, the tsup bundle or the Vitest alias. Libraries
// emitted with `tsc` and packages consumed as source stay on relative imports.
export const SOURCE_ALIAS_WORKSPACES = {
  "apps/app": ".",
  "apps/cli": "src",
  "apps/create-deesse-app": "src",
  "apps/deesse": "src",
  "apps/deesse-drizzle-adapter": "src",
  "apps/docs": "src",
  "apps/ui": "src",
  "apps/web": "src",
  "packages/api": "src",
  "packages/auth": "src",
  "packages/cache": "src",
  "packages/content": "src",
  "packages/contracts": "src",
  "packages/core": "src",
  "packages/database": "src",
  "packages/email": "src",
  "packages/env": "src",
  "packages/mcp": "src",
  "packages/registry": "src",
  "packages/storage": "src",
  "packages/vitest-config": "src",
}

export const REPO_ROOT = fileURLToPath(new URL("../../", import.meta.url))

// `vi` helpers whose first string argument is a module specifier.
export const VI_MODULE_METHODS = new Set([
  "doMock",
  "doUnmock",
  "importActual",
  "importMock",
  "mock",
  "unmock",
])

const MODULE_EXTENSIONS = new Set([
  "",
  ".cjs",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".mts",
  ".ts",
  ".tsx",
])

function isInside(path, directory) {
  return path === directory || path.startsWith(directory + sep)
}

export function sourceAliasRoot(filename) {
  for (const [workspace, root] of Object.entries(SOURCE_ALIAS_WORKSPACES)) {
    const workspaceDirectory = join(REPO_ROOT, workspace)
    if (isInside(filename, workspaceDirectory)) {
      return join(workspaceDirectory, root)
    }
  }
  return null
}

// Returns the `@/` specifier that replaces a relative module specifier written
// in `filename`, or null when the specifier must stay as it is: not relative,
// not a module file (assets such as CSS), written outside the source root
// (tests and scripts beside it), or leaving the source root.
export function localAliasSpecifier(filename, specifier) {
  if (!specifier.startsWith("./") && !specifier.startsWith("../")) return null
  if (!MODULE_EXTENSIONS.has(extname(specifier))) return null
  const sourceRoot = sourceAliasRoot(filename)
  if (sourceRoot === null || !isInside(filename, sourceRoot)) return null
  const target = resolve(dirname(filename), specifier)
  if (target === sourceRoot || !isInside(target, sourceRoot)) return null
  return `@/${relative(sourceRoot, target).split(sep).join("/")}`
}
