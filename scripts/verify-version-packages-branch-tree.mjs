import { execFileSync } from "node:child_process"
import { mkdtempSync, rmSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { isAllowedVersionPath, validateChangedPaths } from "./validate-version-packages-diff.mjs"
import { findVersionBranchStart, validateVersionBranchHistory } from "./version-packages-tree-guard.mjs"
import { normalizeVersionPlan, parsePlanTrailers, prepareVersionPackages } from "./version-packages-plan.mjs"

const pnpmVersion = "12.30.0"

function git(args, options = {}) {
  return execFileSync("git", args, { encoding: "utf8", ...options }).trim()
}

function isAncestor(ancestor, descendant, repositoryRoot = process.cwd()) {
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", ancestor, descendant], {
      cwd: repositoryRoot,
      stdio: "ignore",
    })
    return true
  } catch {
    return false
  }
}

export function reconstructVersionTrees(sourceSha, plan, repositoryRoot = process.cwd()) {
  const normalizedPlan = normalizeVersionPlan(plan)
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

  function snapshotTree(worktree) {
    git(["add", "-A"], { cwd: worktree })
    const changed = git(["diff", "--cached", "--name-only", sourceSha], { cwd: worktree })
      .split("\n")
      .filter(Boolean)
    const unexpected = changed.filter((file) => !isAllowedVersionPath(file))
    if (unexpected.length) {
      throw new Error(
        `Reconstructed source ${sourceSha} changed paths outside the version allowlist: ${unexpected.join(", ")}`,
      )
    }
    if (changed.length) validateChangedPaths(changed)
    return git(["write-tree"], { cwd: worktree })
  }

  return withSourceClone((worktree) => {
    prepareVersionPackages({ cwd: worktree, ...normalizedPlan })
    return snapshotTree(worktree)
  })
}

export function verifyVersionPackagesBranchTree({ headSha, currentSourceSha, repositoryRoot = process.cwd() }) {
  const installedPnpm = execFileSync("pnpm", ["--version"], { encoding: "utf8" }).trim()
  if (installedPnpm !== pnpmVersion) {
    throw new Error(`The tree guard requires pnpm ${pnpmVersion}, found ${installedPnpm}.`)
  }
  const gitInRepository = (args) => git(args, { cwd: repositoryRoot })
  const allFirstParentCommits = gitInRepository(["rev-list", "--first-parent", "--reverse", headSha])
    .split("\n")
    .filter(Boolean)
  const readCommit = (sha) => {
    const lines = gitInRepository(["rev-list", "--parents", "-n", "1", sha]).split(" ")
    return {
      sha: lines[0],
      parents: lines.slice(1),
      tree: gitInRepository(["rev-parse", `${sha}^{tree}`]),
      message: gitInRepository(["show", "-s", "--format=%B", sha]),
    }
  }
  const { anchorSha, firstGeneratedIndex } = findVersionBranchStart({
    firstParentCommits: allFirstParentCommits,
    currentSourceSha,
    readCommit,
    isAncestor: (ancestor, descendant) => isAncestor(ancestor, descendant, repositoryRoot),
  })
  const commits = allFirstParentCommits.slice(firstGeneratedIndex)
  const treesBySource = new Map()
  const result = validateVersionBranchHistory({
    baselineSha: anchorSha,
    headSha,
    currentSourceSha,
    firstParentCommits: commits,
    isAncestor: (ancestor, descendant) => isAncestor(ancestor, descendant, repositoryRoot),
    readCommit,
    reconstructTrees(sourceSha, commit) {
      const plan = parsePlanTrailers(commit.message)
      const key = `${sourceSha}:${plan.canaryPackages.join(",")}:${plan.stablePackages.join(",")}`
      if (!treesBySource.has(key)) {
        treesBySource.set(key, reconstructVersionTrees(sourceSha, plan, repositoryRoot))
      }
      return [treesBySource.get(key)]
    },
  })
  process.stdout.write(
    `Verified ${result.commits} complete generated version trees through ${result.headSha}; latest source ${result.latestSourceSha}.\n`,
  )
  return result
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  try {
    const [headSha, currentSourceSha] = process.argv.slice(2)
    if (!headSha || !currentSourceSha) throw new Error("Expected the observed branch head and current staging SHA.")
    verifyVersionPackagesBranchTree({ headSha, currentSourceSha })
  } catch (error) {
    console.error(`::error::${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}
