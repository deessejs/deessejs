import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import test from "node:test"
import { isAllowedVersionPath, validateChangedPaths } from "./validate-version-packages-diff.mjs"
import { findVersionBranchStart, validateVersionBranchHistory } from "./version-packages-tree-guard.mjs"

const branch = "automation/version-packages"
const reconcileScript = new URL("./reconcile-version-packages-branch.mjs", import.meta.url).pathname

function git(cwd, args, options = {}) {
  return execFileSync("git", args, { cwd, encoding: "utf8", ...options }).trim()
}

function commit(cwd, message, author, email) {
  git(cwd, ["add", "-A"])
  git(cwd, ["commit", "-m", message], {
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: author,
      GIT_AUTHOR_EMAIL: email,
      GIT_COMMITTER_NAME: author,
      GIT_COMMITTER_EMAIL: email,
    },
  })
}

function setup(t, { forgedStart = true } = {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), "version-branch-reconcile-"))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const origin = path.join(root, "origin.git")
  const seed = path.join(root, "seed")
  const attacker = path.join(root, "attacker")
  const workflow = path.join(root, "workflow")
  execFileSync("git", ["init", "--bare", "--initial-branch=staging", origin])
  execFileSync("git", ["init", "--initial-branch=staging", seed])
  git(seed, ["config", "user.name", "seed"])
  git(seed, ["config", "user.email", "seed@example.test"])
  mkdirSync(path.join(seed, "apps/cli"), { recursive: true })
  writeFileSync(path.join(seed, "apps/cli/package.json"), '{"name":"@deessejs/cli","version":"4.0.0"}\n')
  commit(seed, "seed staging", "seed", "seed@example.test")
  const sourceSha = git(seed, ["rev-parse", "HEAD"])
  git(seed, ["remote", "add", "origin", origin])
  git(seed, ["push", "origin", "staging"])

  execFileSync("git", ["clone", origin, attacker])
  git(attacker, ["config", "user.name", "attacker"])
  git(attacker, ["config", "user.email", "attacker@example.test"])
  git(attacker, ["checkout", "-b", branch, "origin/staging"])
  writeFileSync(path.join(attacker, "apps/cli/package.json"), '{"name":"@deessejs/cli","version":"99.0.0"}\n')
  mkdirSync(path.join(attacker, ".changeset"), { recursive: true })
  writeFileSync(path.join(attacker, ".changeset/ledger.yaml"), "attacker: true\n")
  const marker = `Version-Packages-Source: ${sourceSha}`
  commit(
    attacker,
    `spoofed generated commit\n\n${marker}${forgedStart ? `\nVersion-Packages-Start: ${sourceSha}` : ""}`,
    "github-actions[bot]",
    "github-actions[bot]@users.noreply.github.com",
  )
  const adversarialSha = git(attacker, ["rev-parse", "HEAD"])
  git(attacker, ["push", "origin", `${branch}:refs/heads/${branch}`])

  execFileSync("git", ["clone", origin, workflow])
  git(workflow, ["checkout", "staging"])
  writeFileSync(path.join(workflow, "apps/cli/package.json"), '{"name":"@deessejs/cli","version":"4.1.0-canary.0"}\n')
  mkdirSync(path.join(workflow, ".changeset"), { recursive: true })
  writeFileSync(path.join(workflow, ".changeset/ledger.yaml"), "trusted: true\n")
  return { attacker, adversarialSha, origin, root, seed, sourceSha, workflow }
}

function runReconcile(repo, expectedRemoteSha, sourceSha = repo.sourceSha) {
  return spawnSync(process.execPath, [reconcileScript, branch, sourceSha, expectedRemoteSha, "@deessejs/cli", ""], {
    cwd: repo.workflow,
    encoding: "utf8",
    env: process.env,
  })
}

test("spoofed bot metadata and allowed paths cannot authorize branch adoption", (t) => {
  const repo = setup(t)
  const forged = git(repo.attacker, ["show", "-s", "--format=%an%x00%ae%x00%B", repo.adversarialSha]).split("\0")
  assert.equal(forged[0], "github-actions[bot]")
  assert.equal(forged[1], "github-actions[bot]@users.noreply.github.com")
  assert.deepEqual(
    git(repo.attacker, ["diff-tree", "--no-commit-id", "--name-only", "-r", repo.adversarialSha]).split("\n").sort(),
    [".changeset/ledger.yaml", "apps/cli/package.json"],
  )
  assert.equal(isAllowedVersionPath("apps/cli/package.json"), true)
  assert.equal(isAllowedVersionPath("pnpm-workspace.yaml"), true)
  assert.throws(() => validateChangedPaths(["README.md"]))

  const firstParentCommits = [repo.sourceSha, repo.adversarialSha]
  const readCommit = (sha) => {
    const parents = git(repo.workflow, ["rev-list", "--parents", "-n", "1", sha]).split(" ").slice(1)
    return {
      sha,
      parents,
      tree: git(repo.workflow, ["rev-parse", `${sha}^{tree}`]),
      message: git(repo.workflow, ["show", "-s", "--format=%B", sha]),
    }
  }
  const isAncestor = (ancestor, descendant) =>
    ancestor === descendant || spawnSync("git", ["merge-base", "--is-ancestor", ancestor, descendant], { cwd: repo.workflow }).status === 0
  const { anchorSha, firstGeneratedIndex } = findVersionBranchStart({
    firstParentCommits,
    readCommit,
    isAncestor,
    currentSourceSha: repo.sourceSha,
  })
  assert.equal(anchorSha, repo.sourceSha)
  assert.equal(firstGeneratedIndex, 1)
  assert.throws(
    () => validateVersionBranchHistory({
      baselineSha: anchorSha,
      headSha: repo.adversarialSha,
      currentSourceSha: repo.sourceSha,
      firstParentCommits: firstParentCommits.slice(firstGeneratedIndex),
      readCommit,
      isAncestor,
      reconstructTrees: () => ["0".repeat(40)],
    }),
    /does not match a complete pnpm release reconstruction/,
  )
  assert.equal(git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0], repo.adversarialSha)
})

test("a concurrent human branch update causes a closed failure without replacing its head", (t) => {
  const repo = setup(t)
  git(repo.attacker, ["push", "origin", "--delete", branch])
  const first = runReconcile(repo, "")
  assert.equal(first.status, 0, first.stderr)
  const priorSha = git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0]

  git(repo.attacker, ["fetch", "origin", branch])
  git(repo.attacker, ["checkout", branch])
  git(repo.attacker, ["reset", "--hard", `origin/${branch}`])
  writeFileSync(path.join(repo.attacker, "apps/cli/package.json"), '{"name":"@deessejs/cli","version":"88.0.0"}\n')
  commit(repo.attacker, "human branch edit", "human", "human@example.test")
  const humanSha = git(repo.attacker, ["rev-parse", "HEAD"])
  git(repo.attacker, ["push", "origin", `${branch}:refs/heads/${branch}`])

  const stale = runReconcile(repo, priorSha)
  assert.notEqual(stale.status, 0)
  assert.match(stale.stderr, /changed after observation/)
  assert.equal(git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0], humanSha)
  git(repo.workflow, ["fetch", "origin", branch])
  assert.equal(JSON.parse(git(repo.workflow, ["show", `${humanSha}:apps/cli/package.json`])).version, "88.0.0")
})

test("the first ordinary bot run creates a staging-anchored branch without a configured baseline", (t) => {
  const repo = setup(t)
  git(repo.attacker, ["push", "origin", "--delete", branch])
  const first = runReconcile(repo, "")
  assert.equal(first.status, 0, first.stderr)
  const createdSha = git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0]
  assert.equal(git(repo.workflow, ["rev-list", "--parents", "-n", "1", createdSha]).split(" ")[1], repo.sourceSha)
  assert.match(git(repo.workflow, ["show", "-s", "--format=%B", createdSha]), new RegExp(`Version-Packages-Start: ${repo.sourceSha}`))

  const retry = runReconcile(repo, createdSha)
  assert.equal(retry.status, 0, retry.stderr)
  assert.match(retry.stdout, /^already-current /)
  assert.equal(git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0], createdSha)
})

test("deleting and recreating an unchanged branch bootstraps the same tree from staging", (t) => {
  const repo = setup(t)
  git(repo.attacker, ["push", "origin", "--delete", branch])
  assert.equal(runReconcile(repo, "").status, 0)
  const firstHead = git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0]
  assert.equal(git(repo.workflow, ["rev-list", "--parents", "-n", "1", firstHead]).split(" ")[1], repo.sourceSha)
  const firstTree = git(repo.workflow, ["rev-parse", `${firstHead}^{tree}`])

  git(repo.attacker, ["push", "origin", "--delete", branch])
  const recreated = runReconcile(repo, "")
  assert.equal(recreated.status, 0, recreated.stderr)
  const recreatedHead = git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0]
  assert.equal(git(repo.workflow, ["rev-parse", `${recreatedHead}^{tree}`]), firstTree)
  assert.equal(git(repo.workflow, ["rev-list", "--parents", "-n", "1", recreatedHead]).split(" ")[1], repo.sourceSha)
  assert.match(
    git(repo.workflow, ["show", "-s", "--format=%B", recreatedHead]),
    new RegExp(`Version-Packages-Start: ${repo.sourceSha}`),
  )
})

test("repeated updates retain staging ancestry across merges into staging without a configured baseline", (t) => {
  const repo = setup(t)
  git(repo.attacker, ["push", "origin", "--delete", branch])
  assert.equal(runReconcile(repo, "").status, 0)
  let versionHead = git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0]

  for (const [index, version] of ["4.2.0-canary.0", "4.3.0-canary.0"].entries()) {
    git(repo.seed, ["fetch", "origin", branch])
    git(repo.seed, ["merge", "--no-edit", "--no-ff", `origin/${branch}`])
    git(repo.seed, ["push", "origin", "staging"])
    const stagingSource = git(repo.seed, ["rev-parse", "HEAD"])

    git(repo.workflow, ["fetch", "origin", "staging"])
    git(repo.workflow, ["reset", "--hard", "FETCH_HEAD"])
    writeFileSync(
      path.join(repo.workflow, "apps/cli/package.json"),
      `{"name":"@deessejs/cli","version":"${version}"}\n`,
    )
    mkdirSync(path.join(repo.workflow, ".changeset"), { recursive: true })
    writeFileSync(path.join(repo.workflow, ".changeset/ledger.yaml"), `release: ${index + 2}\n`)

    const update = runReconcile(repo, versionHead, stagingSource)
    assert.equal(update.status, 0, update.stderr)
    const updatedHead = git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0]
    const parents = git(repo.workflow, ["rev-list", "--parents", "-n", "1", updatedHead]).split(" ").slice(1)
    assert.deepEqual(parents, [versionHead, stagingSource])
    versionHead = updatedHead
  }
})

test("an unknown preexisting branch with no staging-anchored start fails closed", (t) => {
  const repo = setup(t, { forgedStart: false })
  const firstParentCommits = [repo.sourceSha, repo.adversarialSha]
  const readCommit = (sha) => {
    const parents = git(repo.workflow, ["rev-list", "--parents", "-n", "1", sha]).split(" ").slice(1)
    return { sha, parents, message: git(repo.workflow, ["show", "-s", "--format=%B", sha]) }
  }
  assert.throws(
    () => findVersionBranchStart({
      firstParentCommits,
      readCommit,
      isAncestor: (ancestor, descendant) => ancestor === descendant,
      currentSourceSha: repo.sourceSha,
    }),
    /no staging-anchored initial version commit/,
  )
  assert.equal(git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0], repo.adversarialSha)
})
