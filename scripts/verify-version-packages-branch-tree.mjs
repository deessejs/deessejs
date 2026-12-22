import { execFileSync } from "node:child_process"
import { mkdtempSync, rmSync } from "node:fs"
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
    const debugState = () => {
      if (process.env.PNPM_RELEASE_TREE_DEBUG !== "true") return ""
      return [
        `branch: ${git(["branch", "--show-current"], { cwd: worktree }) || "<detached>"}`,
        `head: ${git(["rev-parse", "HEAD"], { cwd: worktree })}`,
        `remotes:\n${git(["remote", "-v"], { cwd: worktree }) || "<none>"}`,
        `refs:\n${git(["show-ref", "--heads"], { cwd: worktree }) || "<none>"}`,
        `status:\n${git(["status", "--short"], { cwd: worktree }) || "<clean>"}`,
      ].join("\n")
    }
    if (process.env.PNPM_RELEASE_TREE_DEBUG === "true") {
      process.stderr.write(`reconstruction before lane:\n${debugState()}\n`)
    }
    try {
      const output = execFileSync("pnpm", ["lane", "main", "--filter", "@deessejs/cli"], {
        cwd: worktree,
        stdio: "pipe",
        encoding: "utf8",
        env: pnpmEnvironment,
      })
      if (process.env.PNPM_RELEASE_TREE_DEBUG === "true") {
        process.stderr.write(`reconstruction lane output:\n${output}\n`)
      }
    } catch (error) {
      const output = `${error.stdout ?? ""}${error.stderr ?? ""}`
      if (!output.includes("ERR_PNPM_VERSIONING_NO_PACKAGES")) throw error
      if (process.env.PNPM_RELEASE_TREE_DEBUG === "true") {
        const debugFile = (relative) => {
          try {
            return execFileSync("cat", [path.join(worktree, relative)], { encoding: "utf8" }).trim()
          } catch {
            return "<missing>"
          }
        }
        process.stderr.write(
          [
            "pnpm lane main selected no packages during tree reconstruction.",
            `workspace: ${git(["rev-parse", "--show-toplevel"], { cwd: worktree })}`,
            debugState(),
            `lane output:\n${output}`,
            `workspace manifest:\n${debugFile("pnpm-workspace.yaml")}`,
            `CLI manifest:\n${debugFile("packages/cli/package.json")}`,
            `ledger:\n${debugFile(".changeset/ledger.yaml")}`,
          ].join("\n") + "\n",
        )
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
