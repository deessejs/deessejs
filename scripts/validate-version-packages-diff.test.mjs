import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import test from "node:test"
import { isAllowedVersionPath, validateChangedPaths } from "./validate-version-packages-diff.mjs"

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

function setup(t) {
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
  commit(attacker, `spoofed generated commit\n\n${marker}`, "github-actions[bot]", "github-actions[bot]@users.noreply.github.com")
  const adversarialSha = git(attacker, ["rev-parse", "HEAD"])
  git(attacker, ["push", "origin", `${branch}:refs/heads/${branch}`])

  execFileSync("git", ["clone", origin, workflow])
  git(workflow, ["checkout", "staging"])
  writeFileSync(path.join(workflow, "apps/cli/package.json"), '{"name":"@deessejs/cli","version":"4.1.0-canary.0"}\n')
  mkdirSync(path.join(workflow, ".changeset"), { recursive: true })
  writeFileSync(path.join(workflow, ".changeset/ledger.yaml"), "trusted: true\n")
  const observedRemoteSha = git(workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0]
  return { attacker, adversarialSha, origin, root, sourceSha, workflow, observedRemoteSha }
}

function runReconcile(repo, expectedRemoteSha, baselineSha, bootstrap = false) {
  return spawnSync(process.execPath, [reconcileScript, branch, repo.sourceSha, expectedRemoteSha], {
    cwd: repo.workflow,
    encoding: "utf8",
    env: { ...process.env, BASELINE_SHA: baselineSha, BOOTSTRAP_BRANCH: String(bootstrap) },
  })
}

test("spoofed bot metadata and allowed paths cannot control the reconciled tree; retries are idempotent", (t) => {
  const repo = setup(t)
  const forged = git(repo.attacker, ["show", "-s", "--format=%an%x00%ae%x00%B", repo.adversarialSha]).split("\0")
  assert.equal(forged[0], "github-actions[bot]")
  assert.equal(forged[1], "github-actions[bot]@users.noreply.github.com")
  assert.deepEqual(
    git(repo.attacker, ["diff-tree", "--no-commit-id", "--name-only", "-r", repo.adversarialSha]).split("\n").sort(),
    [".changeset/ledger.yaml", "apps/cli/package.json"],
  )
  assert.equal(isAllowedVersionPath("apps/cli/package.json"), true)
  assert.throws(() => validateChangedPaths(["README.md"]))

  const unapprovedAdoption = runReconcile(repo, repo.observedRemoteSha, repo.adversarialSha)
  assert.notEqual(unapprovedAdoption.status, 0)
  assert.match(unapprovedAdoption.stderr, /one-time bootstrap dispatch/)
  assert.equal(git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0], repo.adversarialSha)

  const first = runReconcile(repo, repo.observedRemoteSha, repo.adversarialSha, true)
  assert.equal(first.status, 0, first.stderr)
  const generatedSha = git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0]
  assert.notEqual(generatedSha, repo.adversarialSha)
  assert.deepEqual(git(repo.workflow, ["rev-list", "--parents", "-n", "1", generatedSha]).split(" ").slice(1), [repo.adversarialSha])
  assert.equal(JSON.parse(git(repo.workflow, ["show", `${generatedSha}:apps/cli/package.json`])).version, "4.1.0-canary.0")
  assert.equal(git(repo.workflow, ["show", `${generatedSha}:.changeset/ledger.yaml`]), "trusted: true")
  assert.equal(git(repo.workflow, ["show", "-s", "--format=%an", generatedSha]), "github-actions[bot]")

  const retry = runReconcile({ ...repo, sourceSha: repo.sourceSha }, generatedSha, repo.adversarialSha)
  assert.equal(retry.status, 0, retry.stderr)
  assert.match(retry.stdout, /^already-current /)
  assert.equal(git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0], generatedSha)
})

test("a concurrent human branch update causes a closed failure without replacing its head", (t) => {
  const repo = setup(t)
  const first = runReconcile(repo, repo.observedRemoteSha, repo.adversarialSha, true)
  assert.equal(first.status, 0, first.stderr)
  const priorSha = git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0]

  git(repo.attacker, ["fetch", "origin", branch])
  git(repo.attacker, ["checkout", branch])
  git(repo.attacker, ["reset", "--hard", `origin/${branch}`])
  writeFileSync(path.join(repo.attacker, "apps/cli/package.json"), '{"name":"@deessejs/cli","version":"88.0.0"}\n')
  commit(repo.attacker, "human branch edit", "human", "human@example.test")
  const humanSha = git(repo.attacker, ["rev-parse", "HEAD"])
  git(repo.attacker, ["push", "origin", `${branch}:refs/heads/${branch}`])

  const stale = runReconcile(repo, priorSha, repo.adversarialSha)
  assert.notEqual(stale.status, 0)
  assert.match(stale.stderr, /changed after observation/)
  assert.equal(git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0], humanSha)
  git(repo.workflow, ["fetch", "origin", branch])
  assert.equal(JSON.parse(git(repo.workflow, ["show", `${humanSha}:apps/cli/package.json`])).version, "88.0.0")
})

test("the first ordinary bot run creates a marked branch from the reviewed staging baseline", (t) => {
  const repo = setup(t)
  git(repo.attacker, ["push", "origin", "--delete", branch])
  const first = runReconcile(repo, "", repo.sourceSha)
  assert.equal(first.status, 0, first.stderr)
  const createdSha = git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0]
  assert.equal(git(repo.workflow, ["rev-list", "--parents", "-n", "1", createdSha]).split(" ")[1], repo.sourceSha)
  assert.match(git(repo.workflow, ["show", "-s", "--format=%B", createdSha]), /Version-Packages-Bootstrap: [0-9a-f]{40}/)

  const retry = runReconcile(repo, createdSha, repo.sourceSha)
  assert.equal(retry.status, 0, retry.stderr)
  assert.match(retry.stdout, /^already-current /)
  assert.equal(git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0], createdSha)
})

test("an existing branch outside the explicit reviewed baseline fails closed", (t) => {
  const repo = setup(t)
  const unrelatedBaseline = "f".repeat(40)
  const result = runReconcile(repo, repo.observedRemoteSha, unrelatedBaseline)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /does not descend from the explicitly reviewed baseline/)
  assert.equal(git(repo.workflow, ["ls-remote", "origin", `refs/heads/${branch}`]).split(/\s+/)[0], repo.adversarialSha)
})
