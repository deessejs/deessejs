import { createHash } from "node:crypto"
import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { isAllowedVersionPath, validateChangedPaths } from "./validate-version-packages-diff.mjs"
import { validateVersionBranchHistory } from "./version-packages-tree-guard.mjs"

const pnpmVersion = "12.30.0"
const pnpmEnvironment = { ...process.env, CI: "true", COREPACK_ENABLE_AUTO_PIN: "0" }

function git(args, options = {}) {
  return execFileSync("git", args, { encoding: "utf8", ...options }).trim()
}

function isAncestor(ancestor, descendant) {
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", ancestor, descendant], { stdio: "ignore" })
    return true
  } catch {
    return false
  }
}

export function logReleaseTreeState(label, worktree, packageFilter) {
  if (process.env.PNPM_RELEASE_TREE_DEBUG !== "true") return

  function run(args) {
    const result = execFileSync("pnpm", args, {
      cwd: worktree,
      stdio: "pipe",
      encoding: "utf8",
      env: pnpmEnvironment,
    })
    return result.trim()
  }

  function hashFile(file) {
    try {
      return createHash("sha256").update(readFileSync(path.join(worktree, file))).digest("hex")
    } catch (error) {
      if (error?.code === "ENOENT") return null
      throw error
    }
  }

  const packagePath = `packages/${packageFilter.split("/").at(-1)}/package.json`
  const packageManifest = JSON.parse(readFileSync(path.join(worktree, packagePath), "utf8"))
  const rootManifest = JSON.parse(readFileSync(path.join(worktree, "package.json"), "utf8"))
  const workspaceManifest = readFileSync(path.join(worktree, "pnpm-workspace.yaml"), "utf8")
  const changesetDir = path.join(worktree, ".changeset")
  const safeConfigKeys = [
    "filter",
    "ignore-workspace",
    "include-workspace-root",
    "manage-package-manager-versions",
    "recursive-install",
    "shared-workspace-lockfile",
    "workspace-dir",
  ]
  const config = Object.fromEntries(
    safeConfigKeys.map((key) => {
      try {
        return [key, run(["config", "get", key])]
      } catch {
        return [key, "<unset>"]
      }
    }),
  )
  const selection = run(["--filter", packageFilter, "list", "--depth", "-1", "--json"])
  let workspaceRoot
  try {
    workspaceRoot = run(["--workspace-root", "exec", "node", "-p", "process.cwd()"])
  } catch {
    workspaceRoot = "<unresolved>"
  }
  const changesets = readdirSync(changesetDir)
    .filter((name) => name.endsWith(".md") && name !== "README.md")
    .sort()
    .map((name) => ({ name, sha256: hashFile(path.join(".changeset", name)) }))

  process.stderr.write(
    `${label} release state:\n${JSON.stringify(
      {
        cwd: path.resolve(worktree),
        workspaceRoot,
        pnpmVersion: run(["--version"]),
        rootManifest: {
          name: rootManifest.name,
          private: rootManifest.private,
          packageManager: rootManifest.packageManager,
        },
        selectedProjects: JSON.parse(selection),
        packageFilter,
        packageManifest: {
          name: packageManifest.name,
          version: packageManifest.version,
          private: packageManifest.private,
          dependencies: packageManifest.dependencies,
          optionalDependencies: packageManifest.optionalDependencies,
          peerDependencies: packageManifest.peerDependencies,
        },
        versioningConfig: workspaceManifest.match(/^versioning:[\s\S]*$/m)?.[0] ?? null,
        ledgerSha256: hashFile(".changeset/ledger.yaml"),
        changesets,
        config,
        environment: {
          CI: pnpmEnvironment.CI,
          COREPACK_ENABLE_AUTO_PIN: pnpmEnvironment.COREPACK_ENABLE_AUTO_PIN,
          npm_config_filter: process.env.npm_config_filter ?? null,
          pnpm_filter: process.env.PNPM_FILTER ?? null,
          npm_config_workspace_dir: process.env.npm_config_workspace_dir ?? null,
        },
        git: {
          head: git(["rev-parse", "HEAD"], { cwd: worktree }),
          branch: git(["branch", "--show-current"], { cwd: worktree }),
          remotes: git(["remote"], { cwd: worktree }),
          status: git(["status", "--porcelain"], { cwd: worktree }),
        },
      },
      null,
      2,
    )}\n`,
  )
}

export function reconstructVersionTrees(sourceSha, repositoryRoot = process.cwd()) {
  function withSourceClone(run) {
    const tempRoot = mkdtempSync(path.join(os.tmpdir(), "version-packages-tree-"))
    const worktree = path.join(tempRoot, "source")
    try {
      git(["clone", "--quiet", "--shared", "--no-checkout", repositoryRoot, worktree])
      git(["checkout", "--quiet", "--detach", sourceSha], { cwd: worktree })
      const packageJson = JSON.parse(git(["show", `${sourceSha}:package.json`], { cwd: repositoryRoot }))
      if (packageJson.packageManager !== `pnpm@${pnpmVersion}`) {
        throw new Error(`Source ${sourceSha} does not pin packageManager to pnpm@${pnpmVersion}.`)
      }

      return run(worktree)
    } finally {
      rmSync(tempRoot, { recursive: true, force: true })
    }
  }

  function versionTree(worktree) {
    execFileSync("pnpm", ["version", "-r", "--no-git-checks"], {
      cwd: worktree,
      stdio: "pipe",
      encoding: "utf8",
      env: pnpmEnvironment,
    })
  }

  function snapshotTree(worktree) {
    git(["add", "-A"], { cwd: worktree })
    const changed = git(["diff", "--cached", "--name-only", sourceSha], { cwd: worktree })
      .split("\n")
      .filter(Boolean)
    if (changed.some((file) => !isAllowedVersionPath(file))) {
      throw new Error(`Reconstructed source ${sourceSha} changed a path outside the version allowlist.`)
    }
    if (changed.length) validateChangedPaths(changed)
    return git(["write-tree"], { cwd: worktree })
  }

  const canaryTree = withSourceClone((worktree) => {
    versionTree(worktree)
    return snapshotTree(worktree)
  })
  const graduatedTree = withSourceClone((worktree) => {
    versionTree(worktree)
    logReleaseTreeState("reconstruction", worktree, "@deessejs/cli")
    try {
      const laneOutput = execFileSync("pnpm", ["lane", "main", "--filter", "@deessejs/cli"], {
        cwd: worktree,
        stdio: "pipe",
        encoding: "utf8",
        env: pnpmEnvironment,
      })
      if (process.env.PNPM_RELEASE_TREE_DEBUG === "true") {
        process.stderr.write(`reconstruction lane result:\n${laneOutput.trim()}\n`)
      }
    } catch (error) {
      const output = `${error.stdout ?? ""}${error.stderr ?? ""}`
      if (!output.includes("ERR_PNPM_VERSIONING_NO_PACKAGES")) throw error
      if (process.env.PNPM_RELEASE_TREE_DEBUG === "true") {
        process.stderr.write(`reconstruction lane result:\n${output.trim()}\n`)
      }
      return null
    }
    versionTree(worktree)
    return snapshotTree(worktree)
  })
  return [...new Set([canaryTree, graduatedTree].filter(Boolean))]
}

export function verifyVersionPackagesBranchTree({ baselineSha, headSha, currentSourceSha }) {
  if (headSha === baselineSha && process.env.BOOTSTRAP_BRANCH === "true") {
    process.stdout.write(`Explicit bootstrap is pinned to the reviewed baseline ${baselineSha}.\n`)
    return { commits: 0, headSha }
  }
  if (process.env.BOOTSTRAP_BRANCH === "true") {
    throw new Error("Explicit bootstrap requires the observed branch head to equal the reviewed baseline SHA.")
  }
  const installedPnpm = execFileSync("pnpm", ["--version"], { encoding: "utf8" }).trim()
  if (installedPnpm !== pnpmVersion) {
    throw new Error(`The tree guard requires pnpm ${pnpmVersion}, found ${installedPnpm}.`)
  }
  const commits = git(["rev-list", "--first-parent", "--reverse", `${baselineSha}..${headSha}`])
    .split("\n")
    .filter(Boolean)
  const treesBySource = new Map()
  const result = validateVersionBranchHistory({
    baselineSha,
    headSha,
    currentSourceSha,
    firstParentCommits: commits,
    isAncestor,
    readCommit(sha) {
      const lines = git(["rev-list", "--parents", "-n", "1", sha]).split(" ")
      const message = git(["show", "-s", "--format=%B", sha])
      return {
        sha: lines[0],
        parents: lines.slice(1),
        tree: git(["rev-parse", `${sha}^{tree}`]),
        message,
      }
    },
    reconstructTrees(sourceSha) {
      if (!treesBySource.has(sourceSha)) treesBySource.set(sourceSha, reconstructVersionTrees(sourceSha))
      return treesBySource.get(sourceSha)
    },
  })
  process.stdout.write(`Verified ${result.commits} complete generated version trees through ${result.headSha}.\n`)
  return result
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  try {
    const [headSha, currentSourceSha] = process.argv.slice(2)
    const baselineSha = process.env.BASELINE_SHA
    if (!headSha || !currentSourceSha) throw new Error("Expected the observed branch head and current staging SHA.")
    verifyVersionPackagesBranchTree({ baselineSha, headSha, currentSourceSha })
  } catch (error) {
    console.error(`::error::${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}
