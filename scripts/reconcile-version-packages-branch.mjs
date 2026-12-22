import { execFileSync } from "node:child_process"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { isAllowedVersionPath, validateChangedPaths } from "./validate-version-packages-diff.mjs"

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

function hasBootstrapMarker(remoteSha, baselineSha) {
  // This marker is only a structural hint. The workflow's full-tree guard
  // separately reconstructs every generated commit before this check runs.
  if (!remoteSha || remoteSha === baselineSha || !isAncestor(baselineSha, remoteSha)) return false
  const commits = git(["rev-list", "--first-parent", "--reverse", `${baselineSha}..${remoteSha}`])
    .split("\n")
    .filter(Boolean)
  if (commits.length === 0) return false
  const firstMessage = git(["show", "-s", "--format=%B", commits[0]])
  return firstMessage.split("\n").includes(`Version-Packages-Bootstrap: ${baselineSha}`)
}

function statusPaths() {
  return execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], { encoding: "utf8" })
    .split("\n")
    .filter(Boolean)
    .map((line) => line.slice(3))
}

export function reconcileVersionBranch({ branch, sourceSha, expectedRemoteSha, baselineSha, bootstrap = false }) {
  if (branch !== "automation/version-packages") throw new Error("Unexpected version PR branch name.")
  if (!/^[0-9a-f]{40,64}$/.test(sourceSha)) throw new Error("Source SHA is not a full Git object ID.")
  if (!/^[0-9a-f]{40,64}$/.test(baselineSha ?? "")) {
    throw new Error("A reviewed version branch baseline SHA is required.")
  }
  if (expectedRemoteSha && !/^[0-9a-f]{40,64}$/.test(expectedRemoteSha)) {
    throw new Error("Observed version branch SHA is not a full Git object ID.")
  }
  if (!expectedRemoteSha && bootstrap) throw new Error("Branch bootstrap was requested, but the version branch does not exist.")
  if (expectedRemoteSha && !isAncestor(baselineSha, expectedRemoteSha)) {
    throw new Error("Existing version branch does not descend from the explicitly reviewed baseline SHA. Refusing adoption.")
  }
  if (!isAncestor(baselineSha, sourceSha)) {
    throw new Error("Current staging source does not descend from the explicitly reviewed version branch baseline.")
  }
  if (expectedRemoteSha) {
    const bootstrapped = hasBootstrapMarker(expectedRemoteSha, baselineSha)
    if (bootstrap && (bootstrapped || expectedRemoteSha !== baselineSha)) {
      throw new Error("One-time bootstrap requires the current branch head to equal the reviewed baseline SHA exactly.")
    }
    if (!bootstrap && !bootstrapped) {
      throw new Error("Existing version branch has no initial bootstrap marker. Review its current head, set the exact baseline SHA, and run the one-time bootstrap dispatch.")
    }
  }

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
    if (remoteTree === tree && isAncestor(sourceSha, currentRemoteSha) && !bootstrap) {
      return { changed: false, head: currentRemoteSha }
    }
  }

  const parents = currentRemoteSha ? [currentRemoteSha] : [baselineSha]
  if (!isAncestor(sourceSha, parents[0])) parents.push(sourceSha)
  const message = [
    "chore: prepare package versions",
    "",
    `Version-Packages-Source: ${sourceSha}`,
    ...(!expectedRemoteSha || bootstrap ? [`Version-Packages-Bootstrap: ${baselineSha}`] : []),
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
    const [branch, sourceSha, expectedRemoteSha = ""] = process.argv.slice(2)
    const result = reconcileVersionBranch({
      branch,
      sourceSha,
      expectedRemoteSha,
      baselineSha: process.env.BASELINE_SHA,
      bootstrap: process.env.BOOTSTRAP_BRANCH === "true",
    })
    process.stdout.write(`${result.changed ? "updated" : "already-current"} ${result.head}\n`)
  } catch (error) {
    console.error(`::error::${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}
