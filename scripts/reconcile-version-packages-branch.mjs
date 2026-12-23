import { execFileSync } from "node:child_process"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { isAllowedVersionPath, validateChangedPaths } from "./validate-version-packages-diff.mjs"
import { normalizeVersionPlan, planTrailers } from "./version-packages-plan.mjs"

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

function statusPaths() {
  return execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], { encoding: "utf8" })
    .split("\n")
    .filter(Boolean)
    .map((line) => line.slice(3))
}

export function reconcileVersionBranch({ branch, sourceSha, expectedRemoteSha, canaryPackages, stablePackages }) {
  if (branch !== "automation/version-packages") throw new Error("Unexpected version PR branch name.")
  if (!/^[0-9a-f]{40,64}$/.test(sourceSha)) throw new Error("Source SHA is not a full Git object ID.")
  if (expectedRemoteSha && !/^[0-9a-f]{40,64}$/.test(expectedRemoteSha)) {
    throw new Error("Observed version branch SHA is not a full Git object ID.")
  }
  const plan = normalizeVersionPlan({ canaryPackages, stablePackages })

  const changedPaths = statusPaths()
  validateChangedPaths(changedPaths)
  execFileSync("git", ["add", "-A"])
  const stagedPaths = git(["diff", "--cached", "--name-only"]).split("\n").filter(Boolean)
  if (stagedPaths.some((path) => !isAllowedVersionPath(path))) {
    throw new Error("The staged version tree contains an unexpected path.")
  }
  const tree = git(["write-tree"])
  const currentRemoteSha = git(["ls-remote", "origin", `refs/heads/${branch}`])
    .split(/\s+/)[0] ?? ""
  if (currentRemoteSha !== expectedRemoteSha) {
    throw new Error("Version branch changed after observation. No update was pushed; rerun reconciliation.")
  }

  if (currentRemoteSha) {
    const remoteTree = git(["rev-parse", `${currentRemoteSha}^{tree}`])
    if (remoteTree === tree && isAncestor(sourceSha, currentRemoteSha)) {
      return { changed: false, head: currentRemoteSha }
    }
  }

  const parents = currentRemoteSha ? [currentRemoteSha] : [sourceSha]
  if (currentRemoteSha && !isAncestor(sourceSha, parents[0])) parents.push(sourceSha)
  const message = [
    "chore: prepare package versions",
    "",
    `Version-Packages-Source: ${sourceSha}`,
    ...planTrailers(plan),
    ...(!expectedRemoteSha ? [`Version-Packages-Start: ${sourceSha}`] : []),
    "Version-Packages-Reconcile: append-only",
    "",
  ].join("\n")
  const commitArgs = ["commit-tree", tree, ...parents.flatMap((parent) => ["-p", parent])]
  const head = git(commitArgs, {
    input: message,
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: "github-actions[bot]",
      GIT_AUTHOR_EMAIL: "github-actions[bot]@users.noreply.github.com",
      GIT_COMMITTER_NAME: "github-actions[bot]",
      GIT_COMMITTER_EMAIL: "github-actions[bot]@users.noreply.github.com",
    },
  })

  // This is intentionally a regular fast-forward push. If another actor moves
  // the ref after the comparison above, Git rejects this update instead of
  // replacing their commit.
  execFileSync("git", ["push", "origin", `${head}:refs/heads/${branch}`], { stdio: "inherit" })
  return { changed: true, head }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    const [branch, sourceSha, expectedRemoteSha = "", canarySelection = "", stableSelection = ""] = process.argv.slice(2)
    const canaryPackages = canarySelection ? canarySelection.split(",") : []
    const stablePackages = stableSelection ? stableSelection.split(",") : []
    const result = reconcileVersionBranch({
      branch,
      sourceSha,
      expectedRemoteSha,
      canaryPackages,
      stablePackages,
    })
    process.stdout.write(`${result.changed ? "updated" : "already-current"} ${result.head}\n`)
  } catch (error) {
    console.error(`::error::${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}
