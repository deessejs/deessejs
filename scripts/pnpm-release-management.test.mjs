import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import test from "node:test"
import { reconstructVersionTrees } from "./verify-version-packages-branch-tree.mjs"
import { validateVersionBranchHistory } from "./version-packages-tree-guard.mjs"

const PNPM_VERSION = "12.30.0"

function fixture(t) {
  const root = mkdtempSync(path.join(os.tmpdir(), "pnpm-release-management-"))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const write = (relative, value) => {
    const file = path.join(root, relative)
    mkdirSync(path.dirname(file), { recursive: true })
    writeFileSync(file, value)
  }
  write(
    "package.json",
    `${JSON.stringify({
      name: "pnpm-release-management-fixture",
      private: true,
      packageManager: `pnpm@${PNPM_VERSION}`,
    }, null, 2)}\n`,
  )
  write(
    "pnpm-workspace.yaml",
    [
      "packages:",
      "  - packages/*",
      "versioning:",
      "  changelog:",
      "    storage: repository",
      "  lanes:",
      '    "@fixture/cli": canary',
      "",
    ].join("\n"),
  )
  writePackage("core", "@fixture/core", "1.0.0", {})
  writePackage("cli", "@fixture/cli", "4.0.0", { "@fixture/core": "workspace:^" })
  writePackage("ui", "@fixture/ui", "0.4.0", {})

  function writePackage(directory, name, version, dependencies) {
    write(
      `packages/${directory}/package.json`,
      `${JSON.stringify({ name, version, private: true, dependencies }, null, 2)}\n`,
    )
  }

  function intent(name, entries) {
    const packageBumps = Object.entries(entries)
      .map(([packageName, bump]) => `"${packageName}": ${bump}`)
      .join("\n")
    write(`.changeset/${name}.md`, `---\n${packageBumps}\n---\n\nFixture intent ${name}.\n`)
  }

  function run(args) {
    const result = spawnSync("pnpm", args, {
      cwd: root,
      encoding: "utf8",
      env: { ...process.env, CI: "true", COREPACK_ENABLE_AUTO_PIN: "0" },
    })
    assert.equal(
      result.status,
      0,
      `pnpm ${args.join(" ")} failed\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
    )
    return `${result.stdout}${result.stderr}`
  }

  function version(directory) {
    return JSON.parse(readFileSync(path.join(root, `packages/${directory}/package.json`), "utf8")).version
  }

  return { root, intent, run, version }
}

test("the release fixture uses the exact pnpm version under review", (t) => {
  const repo = fixture(t)
  const result = spawnSync("pnpm", ["--version"], { cwd: repo.root, encoding: "utf8" })
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout.trim(), PNPM_VERSION)
})

test("filtered Changesets intents can release CLI on canary and UI on stable", (t) => {
  const repo = fixture(t)
  repo.intent("cli-and-ui", { "@fixture/cli": "minor", "@fixture/ui": "minor" })

  repo.run(["version", "-r", "--filter", "@fixture/cli"])
  assert.equal(repo.version("cli"), "4.1.0-canary.0")
  assert.equal(repo.version("ui"), "0.4.0")
  assert.equal(repo.version("core"), "1.0.0")
  assert.ok(readFileSync(path.join(repo.root, ".changeset/cli-and-ui.md"), "utf8"))

  repo.run(["version", "-r", "--filter", "@fixture/ui"])
  assert.equal(repo.version("ui"), "0.5.0")
  assert.equal(repo.version("cli"), "4.1.0-canary.0")
  assert.equal(readFileSync(path.join(repo.root, ".changeset/ledger.yaml"), "utf8").length > 0, true)
  assert.equal(readFileSync(path.join(repo.root, "pnpm-workspace.yaml"), "utf8").includes("lanes:"), true)
})

test("workspace dependency closure and lane graduation preserve independent channels", (t) => {
  const repo = fixture(t)
  repo.intent("core-and-dependent-cli", { "@fixture/core": "major" })
  repo.run(["version", "-r", "--filter", "@fixture/core"])
  assert.equal(repo.version("core"), "2.0.0")
  assert.equal(repo.version("cli"), "4.0.1-canary.0")
  assert.equal(repo.version("ui"), "0.4.0")

  repo.intent("cli-patch", { "@fixture/cli": "patch" })
  repo.run(["version", "-r", "--filter", "@fixture/cli"])
  assert.equal(repo.version("cli"), "4.0.1-canary.1")

  repo.run(["lane", "main", "--filter", "@fixture/cli"])
  repo.run(["version", "-r", "--filter", "@fixture/cli"])
  assert.equal(repo.version("cli"), "4.0.1")
  assert.equal(readFileSync(path.join(repo.root, ".changeset/ledger.yaml"), "utf8").length > 0, true)
})

test("the branch guard reconstructs both canary and graduated trees from exact pnpm 12.30.0 source", (t) => {
  const repo = fixture(t)
  repo.intent("initial-cli-patch", { "@fixture/cli": "patch" })
  repo.run(["version", "-r", "--filter", "@fixture/cli"])
  repo.intent("follow-up-cli-patch", { "@fixture/cli": "patch" })
  repo.run(["version", "-r", "--filter", "@fixture/cli"])
  const git = (args) => spawnSync("git", args, { cwd: repo.root, encoding: "utf8" })
  assert.equal(git(["init", "--initial-branch=staging"]).status, 0)
  assert.equal(git(["config", "user.name", "fixture"]).status, 0)
  assert.equal(git(["config", "user.email", "fixture@example.test"]).status, 0)
  assert.equal(git(["add", "-A"]).status, 0)
  assert.equal(git(["commit", "-m", "version source"]).status, 0)
  const sourceSha = git(["rev-parse", "HEAD"]).stdout.trim()
  assert.equal(git(["checkout", "--detach", sourceSha]).status, 0)
  const verifiedTrees = reconstructVersionTrees(sourceSha, repo.root)

  repo.run(["version", "-r"])
  assert.equal(git(["add", "-A"]).status, 0)
  const canaryTree = git(["write-tree"]).stdout.trim()
  assert.ok(verifiedTrees.includes(canaryTree))

  assert.equal(git(["reset", "--hard", sourceSha]).status, 0)
  assert.equal(git(["clean", "-fd"]).status, 0)
  repo.run(["version", "-r", "--no-git-checks"])
  if (process.env.PNPM_RELEASE_TREE_DEBUG === "true") {
    process.stderr.write(
      [
        "fixture before lane:",
        `branch: ${git(["branch", "--show-current"]).stdout.trim() || "<detached>"}`,
        `head: ${git(["rev-parse", "HEAD"]).stdout.trim()}`,
        `remotes:\n${git(["remote", "-v"]).stdout.trim() || "<none>"}`,
        `refs:\n${git(["show-ref", "--heads"]).stdout.trim() || "<none>"}`,
        `status:\n${git(["status", "--short"]).stdout.trim() || "<clean>"}`,
        `CLI manifest:\n${readFileSync(path.join(repo.root, "packages/cli/package.json"), "utf8").trim()}`,
        `ledger:\n${readFileSync(path.join(repo.root, ".changeset/ledger.yaml"), "utf8").trim()}`,
      ].join("\n") + "\n",
    )
  }
  const laneOutput = repo.run(["lane", "main", "--filter", "@fixture/cli"])
  if (process.env.PNPM_RELEASE_TREE_DEBUG === "true") process.stderr.write(`fixture lane output:\n${laneOutput}\n`)
  repo.run(["version", "-r", "--no-git-checks"])
  assert.equal(git(["add", "-A"]).status, 0)
  const graduatedTree = git(["write-tree"]).stdout.trim()
  const treeDifferences = verifiedTrees
    .map((tree) => `candidate ${tree}\n${git(["diff", "--no-ext-diff", "--unified=2", tree, graduatedTree]).stdout}`)
    .join("\n")
  assert.ok(verifiedTrees.includes(graduatedTree), `graduated tree did not reconstruct:\n${treeDifferences}`)
  assert.equal(JSON.parse(readFileSync(path.join(repo.root, "packages/cli/package.json"), "utf8")).version, "4.0.1")
})

test("the branch guard rejects a forged bot commit that edits an allowed package path", (t) => {
  const repo = fixture(t)
  const git = (args, options = {}) => {
    const result = spawnSync("git", args, { cwd: repo.root, encoding: "utf8", ...options })
    assert.equal(result.status, 0, result.stderr)
    return result.stdout.trim()
  }
  git(["init", "--initial-branch=staging"])
  git(["config", "user.name", "fixture"])
  git(["config", "user.email", "fixture@example.test"])
  git(["add", "-A"])
  git(["commit", "-m", "reviewed branch baseline"])
  const baselineSha = git(["rev-parse", "HEAD"])
  repo.intent("guard-cli", { "@fixture/cli": "minor" })
  git(["add", "-A"])
  git(["commit", "-m", "release source"])
  const sourceSha = git(["rev-parse", "HEAD"])
  const reconstructedTrees = reconstructVersionTrees(sourceSha, repo.root)

  repo.run(["version", "-r", "--no-git-checks"])
  const manifestPath = path.join(repo.root, "packages/cli/package.json")
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"))
  manifest.version = "99.0.0"
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  git(["add", "-A"])
  const editedTree = git(["write-tree"])
  const forgedHead = spawnSync(
    "git",
    ["commit-tree", editedTree, "-p", baselineSha, "-p", sourceSha],
    {
      cwd: repo.root,
      encoding: "utf8",
      input: `forged release\n\nVersion-Packages-Source: ${sourceSha}\nVersion-Packages-Bootstrap: ${baselineSha}\n`,
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: "github-actions[bot]",
        GIT_AUTHOR_EMAIL: "github-actions[bot]@users.noreply.github.com",
        GIT_COMMITTER_NAME: "github-actions[bot]",
        GIT_COMMITTER_EMAIL: "github-actions[bot]@users.noreply.github.com",
      },
    },
  )
  assert.equal(forgedHead.status, 0, forgedHead.stderr)
  const headSha = forgedHead.stdout.trim()
  const isAncestor = (ancestor, descendant) =>
    ancestor === descendant || spawnSync("git", ["merge-base", "--is-ancestor", ancestor, descendant], { cwd: repo.root }).status === 0
  assert.throws(
    () =>
      validateVersionBranchHistory({
        baselineSha,
        headSha,
        currentSourceSha: sourceSha,
        firstParentCommits: [headSha],
        readCommit(commitSha) {
          const parents = git(["rev-list", "--parents", "-n", "1", commitSha]).split(" ").slice(1)
          return {
            sha: commitSha,
            parents,
            tree: git(["rev-parse", `${commitSha}^{tree}`]),
            message: git(["show", "-s", "--format=%B", commitSha]),
          }
        },
        isAncestor,
        reconstructTrees: () => reconstructedTrees,
      }),
    /does not match a complete pnpm release reconstruction/,
  )
})

test("the branch guard omits stable reconstruction when the source has no CLI canary", (t) => {
  const repo = fixture(t)
  repo.intent("guard-ui", { "@fixture/ui": "minor" })
  const git = (args) => spawnSync("git", args, { cwd: repo.root, encoding: "utf8" })
  assert.equal(git(["init", "--initial-branch=staging"]).status, 0)
  assert.equal(git(["config", "user.name", "fixture"]).status, 0)
  assert.equal(git(["config", "user.email", "fixture@example.test"]).status, 0)
  assert.equal(git(["add", "-A"]).status, 0)
  assert.equal(git(["commit", "-m", "stable source without canary"]).status, 0)

  const sourceSha = git(["rev-parse", "HEAD"]).stdout.trim()
  const trees = reconstructVersionTrees(sourceSha, repo.root)
  assert.equal(trees.length, 1)
})

test("the branch guard keeps a new CLI minor on canary when pnpm cannot graduate it", (t) => {
  const repo = fixture(t)
  repo.intent("initial-cli-patch", { "@fixture/cli": "patch" })
  repo.run(["version", "-r", "--filter", "@fixture/cli"])
  repo.intent("follow-up-cli-patch", { "@fixture/cli": "patch" })
  repo.run(["version", "-r", "--filter", "@fixture/cli"])
  repo.intent("new-cli-minor", { "@fixture/cli": "minor" })
  const git = (args) => spawnSync("git", args, { cwd: repo.root, encoding: "utf8" })
  assert.equal(git(["init", "--initial-branch=staging"]).status, 0)
  assert.equal(git(["config", "user.name", "fixture"]).status, 0)
  assert.equal(git(["config", "user.email", "fixture@example.test"]).status, 0)
  assert.equal(git(["add", "-A"]).status, 0)
  assert.equal(git(["commit", "-m", "canary source with new minor intent"]).status, 0)

  const sourceSha = git(["rev-parse", "HEAD"]).stdout.trim()
  const trees = reconstructVersionTrees(sourceSha, repo.root)
  assert.equal(trees.length, 1)

  repo.run(["version", "-r", "--no-git-checks"])
  assert.equal(git(["add", "-A"]).status, 0)
  const canaryTree = git(["write-tree"]).stdout.trim()
  assert.deepEqual(trees, [canaryTree])
  assert.equal(
    JSON.parse(readFileSync(path.join(repo.root, "packages/cli/package.json"), "utf8")).version,
    "4.1.0-canary.0",
  )
  assert.match(readFileSync(path.join(repo.root, ".changeset/ledger.yaml"), "utf8"), /new-cli-minor/)
})

test("release artifact validation rejects a stable package that resolves to a canary", (t) => {
  const root = mkdtempSync(path.join(os.tmpdir(), "pnpm-release-artifact-"))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const writeTarball = (name, version, dependencies = {}) => {
    const packageRoot = path.join(root, "package")
    mkdirSync(packageRoot, { recursive: true })
    writeFileSync(path.join(packageRoot, "package.json"), JSON.stringify({ name, version, dependencies }))
    const filename = `${name.replace(/^@/, "").replace("/", "-")}-${version}.tgz`
    const result = spawnSync("tar", ["-czf", path.join(root, filename), "-C", root, "package"], { encoding: "utf8" })
    assert.equal(result.status, 0, result.stderr)
    rmSync(packageRoot, { recursive: true, force: true })
  }
  writeTarball("@deessejs/cli", "4.1.0-canary.0")
  writeTarball("@deessejs/ui", "0.5.0", { "@deessejs/cli": "4.1.0-canary.0" })
  const result = spawnSync(
    process.execPath,
    [new URL("./verify-release-artifacts.mjs", import.meta.url).pathname, root, "a".repeat(40)],
    { encoding: "utf8" },
  )
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /Stable @deessejs\/ui depends on canary @deessejs\/cli/)
})
