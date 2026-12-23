import { execFileSync } from "node:child_process"
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"

const nativeWorkspaces = new Set(["apps/cli", "apps/create-deesse-app"])
const rootInputs = new Set([
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "turbo.json",
  ".npmrc",
  ".node-version",
  ".nvmrc",
  ".github/workflows/ci.yml",
])
const safeRootFiles = new Set([
  "AGENTS.md",
  "CLAUDE.md",
  "CONTRIBUTING.md",
  "README.md",
  "WORKSPACES.md",
  "DESIGN.md",
  "CHANGELOG.md",
  "LICENSE",
])
const safeDirectoryPrefixes = [
  ".agents/",
  ".github/ISSUE_TEMPLATE/",
  ".github/PULL_REQUEST_TEMPLATE/",
  "apps/agent/",
  "apps/app/",
  "apps/deesse-drizzle-adapter/",
  "apps/deesse/",
  "apps/docs/",
  "apps/storybook/",
  "apps/ui/",
  "apps/web/",
  "docs/",
]

function workspaceRootFor(manifestPath) {
  return path.posix.dirname(manifestPath)
}

export function resolveNativeWorkspaceClosure(manifests) {
  const byName = new Map()
  for (const [manifestPath, manifest] of Object.entries(manifests)) {
    if (!manifest || typeof manifest.name !== "string") {
      throw new Error(`Invalid workspace manifest: ${manifestPath}`)
    }
    byName.set(manifest.name, { root: workspaceRootFor(manifestPath), manifest })
  }

  const roots = new Set(nativeWorkspaces)
  const pending = [...nativeWorkspaces]
  while (pending.length > 0) {
    const root = pending.pop()
    const found = [...byName.values()].find((entry) => entry.root === root)
    if (!found) throw new Error(`Missing workspace manifest for ${root}`)
    const dependencies = {
      ...found.manifest.dependencies,
      ...found.manifest.devDependencies,
      ...found.manifest.optionalDependencies,
      ...found.manifest.peerDependencies,
    }
    for (const name of Object.keys(dependencies)) {
      if (!name.startsWith("@workspace/")) continue
      const target = byName.get(name)
      if (!target) throw new Error(`Missing workspace dependency manifest: ${name}`)
      if (!roots.has(target.root)) {
        roots.add(target.root)
        pending.push(target.root)
      }
    }
  }
  return roots
}

export function classifyChangedPaths(paths, workspaceRoots, { force = false, unrelatedWorkspaceRoots = [] } = {}) {
  if (force) return { runMacos: true, reason: "full coverage requested by event policy" }
  if (!Array.isArray(paths) || paths.length === 0) {
    return { runMacos: true, reason: "changed paths are unavailable or empty" }
  }

  for (const rawPath of paths) {
    const file = rawPath.replaceAll("\\", "/").replace(/^\.\//, "")
    if (!file || file.startsWith("/") || file.split("/").includes("..")) {
      return { runMacos: true, reason: `uncertain changed path: ${rawPath || "<empty>"}` }
    }
    if (rootInputs.has(file)) {
      return { runMacos: true, reason: `shared install or workflow input changed: ${file}` }
    }
    if (file.startsWith(".changeset/")) {
      return { runMacos: true, reason: `release candidate changeset changed: ${file}` }
    }
    if (file.startsWith(".github/workflows/")) {
      return { runMacos: true, reason: `CI workflow changed: ${file}` }
    }
    if ([...workspaceRoots].some((root) => file === root || file.startsWith(`${root}/`))) {
      return { runMacos: true, reason: `native smoke workspace dependency changed: ${file}` }
    }
    if (unrelatedWorkspaceRoots.some((root) => file === root || file.startsWith(`${root}/`))) continue
    if (safeRootFiles.has(file) || safeDirectoryPrefixes.some((prefix) => file.startsWith(prefix))) continue
    return { runMacos: true, reason: `unclassified path, running macOS conservatively: ${file}` }
  }
  return { runMacos: false, reason: "all changed paths are documented as unrelated to native smoke" }
}

export function requiresFullCoverage(eventName, ref) {
  return eventName === "workflow_dispatch" || eventName === "merge_group" ||
    (eventName === "push" && ["refs/heads/main", "refs/heads/staging"].includes(ref))
}

export function collectChangedPaths(repoRoot, baseSha, headSha) {
  if (!baseSha || !headSha) throw new Error("comparison commit is unavailable")
  const output = execFileSync("git", ["diff", "--name-only", "-z", "--no-renames", `${baseSha}...${headSha}`], {
    cwd: repoRoot,
    encoding: "utf8",
  })
  return output.split("\0").filter(Boolean)
}

export async function readWorkspaceManifests(repoRoot) {
  const manifests = {}
  for (const workspace of ["apps", "packages"]) {
    for (const entry of await readdir(path.join(repoRoot, workspace), { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const file = `${workspace}/${entry.name}/package.json`
      try {
        manifests[file] = JSON.parse(await readFile(path.join(repoRoot, file), "utf8"))
      } catch (error) {
        if (error?.code !== "ENOENT") throw error
      }
    }
  }
  return manifests
}

if (process.argv[1] && import.meta.url === new URL(`file://${path.resolve(process.argv[1])}`).href) {
  const [eventName, ref, baseSha, headSha, outputFile] = process.argv.slice(2)
  let result
  try {
    const force = requiresFullCoverage(eventName, ref)
    const manifests = await readWorkspaceManifests(process.cwd())
    const workspaceRoots = resolveNativeWorkspaceClosure(manifests)
    const unrelatedWorkspaceRoots = Object.keys(manifests)
      .map(workspaceRootFor)
      .filter((root) => !workspaceRoots.has(root))
    const changedPaths = eventName === "pull_request"
      ? collectChangedPaths(process.cwd(), baseSha, headSha)
      : []
    result = classifyChangedPaths(changedPaths, workspaceRoots, { force, unrelatedWorkspaceRoots })
  } catch (error) {
    result = { runMacos: true, reason: `change gate input could not be verified: ${error.message}` }
  }
  const output = `run_macos=${result.runMacos}\nreason=${result.reason.replace(/[\r\n]/g, " ")}\n`
  process.stdout.write(output)
  if (outputFile) {
    try {
      await (await import("node:fs/promises")).appendFile(outputFile, output)
    } catch (error) {
      process.stderr.write(`Could not write gate output: ${error.message}\n`)
      process.exitCode = 1
    }
  }
}
