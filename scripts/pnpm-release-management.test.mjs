import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"
import { validateVersionPackagesPullRequest } from "./validate-version-packages-pr.mjs"
import { reconstructVersionTrees } from "./verify-version-packages-branch-tree.mjs"
import { validateVersionBranchHistory } from "./version-packages-tree-guard.mjs"
import { normalizeVersionPlan, parsePlanTrailers, planTrailers, prepareVersionPackages } from "./version-packages-plan.mjs"
import { verifyPublishedDependencies } from "./verify-release-dependencies.mjs"
import { verifyReleaseArtifactRun } from "./verify-release-artifact-run.mjs"

const PNPM_VERSION = "12.30.0"
const REPOSITORY_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

test("the admin example declares the internal UI dependency with workspace protocol", () => {
  const packageJson = JSON.parse(
    readFileSync(
      path.join(REPOSITORY_ROOT, "examples/next-shadcn-admin/apps/web/package.json"),
      "utf8",
    ),
  )
  assert.equal(packageJson.dependencies["@deessejs/ui"], "workspace:^")
})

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
      '    "@deessejs/cli": canary',
      '    "@deessejs/ui": canary',
      '    "deesse": canary',
      '    "@deessejs/drizzle-adapter": canary',
      "",
    ].join("\n"),
  )
  writePackage("core", "@fixture/core", "1.0.0", {})
  writePackage("cli", "@deessejs/cli", "4.0.0", { "@fixture/core": "workspace:^" })
  writePackage("ui", "@deessejs/ui", "0.4.0", {})
  writePackage("deesse", "deesse", "1.0.0", {}, {
    peerDependencies: { "@deessejs/ui": "workspace:^" },
    peerDependenciesMeta: { "@deessejs/ui": { optional: true } },
  })
  writePackage("drizzle-adapter", "@deessejs/drizzle-adapter", "2.0.0", {}, {
    peerDependencies: { deesse: "workspace:^" },
  })

  function writePackage(directory, name, version, dependencies, metadata = {}) {
    write(
      `packages/${directory}/package.json`,
      `${JSON.stringify({ name, version, private: true, dependencies, ...metadata }, null, 2)}\n`,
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
  repo.intent("cli-and-ui", { "@deessejs/cli": "minor", "@deessejs/ui": "minor" })

  repo.run(["version", "-r", "--filter", "@deessejs/cli"])
  assert.equal(repo.version("cli"), "4.1.0-canary.0")
  assert.equal(repo.version("ui"), "0.4.0")
  assert.equal(repo.version("core"), "1.0.0")
  assert.ok(readFileSync(path.join(repo.root, ".changeset/cli-and-ui.md"), "utf8"))

  repo.run(["lane", "main", "--filter", "@deessejs/ui"])
  repo.run(["version", "-r", "--filter", "@deessejs/ui"])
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

  repo.intent("cli-patch", { "@deessejs/cli": "patch" })
  repo.run(["version", "-r", "--filter", "@deessejs/cli"])
  assert.equal(repo.version("cli"), "4.0.1-canary.1")

  repo.run(["lane", "main", "--filter", "@deessejs/cli"])
  repo.run(["version", "-r", "--filter", "@deessejs/cli"])
  assert.equal(repo.version("cli"), "4.0.1")
  assert.equal(readFileSync(path.join(repo.root, ".changeset/ledger.yaml"), "utf8").length > 0, true)
})

test("selected packages graduate independently while unselected packages remain canary", (t) => {
  const repo = fixture(t)
  repo.intent("all-public-packages", {
    "@deessejs/cli": "minor",
    "@deessejs/ui": "minor",
    deesse: "minor",
    "@deessejs/drizzle-adapter": "minor",
  })
  const plan = {
    canaryPackages: ["@deessejs/cli", "deesse", "@deessejs/drizzle-adapter"],
    stablePackages: ["@deessejs/ui"],
  }
  const git = (args) => spawnSync("git", args, { cwd: repo.root, encoding: "utf8" })
  assert.equal(git(["init", "--initial-branch=staging"]).status, 0)
  assert.equal(git(["config", "user.name", "fixture"]).status, 0)
  assert.equal(git(["config", "user.email", "fixture@example.test"]).status, 0)
  assert.equal(git(["add", "-A"]).status, 0)
  assert.equal(git(["commit", "-m", "multi-package source"]).status, 0)
  const sourceSha = git(["rev-parse", "HEAD"]).stdout.trim()
  const reconstructedTree = reconstructVersionTrees(sourceSha, plan, repo.root)
  prepareVersionPackages({ cwd: repo.root, ...plan })
  assert.equal(git(["add", "-A"]).status, 0)
  assert.equal(reconstructedTree, git(["write-tree"]).stdout.trim())
  assert.equal(repo.version("cli"), "4.1.0-canary.0")
  assert.equal(repo.version("ui"), "0.5.0")
  assert.ok(repo.version("deesse").startsWith("1.1.0-canary."))
  assert.ok(repo.version("drizzle-adapter").startsWith("2.1.0-canary."))
  assert.ok(
    JSON.parse(readFileSync(path.join(repo.root, "packages/deesse/package.json"), "utf8")).peerDependencies[
      "@deessejs/ui"
    ].startsWith("workspace:^"),
  )
  assert.deepEqual(parsePlanTrailers(planTrailers(plan).join("\n")), normalizeVersionPlan(plan))
  assert.throws(
    () => normalizeVersionPlan({ canaryPackages: ["@deessejs/cli"], stablePackages: ["@deessejs/cli"] }),
    /cannot be selected for canary and stable/,
  )
  assert.throws(() => parsePlanTrailers("Version-Packages-Canary: forged\nVersion-Packages-Stable: "), /public release allowlist/)
})

test("an ordinary staging run preserves a graduated lane while other packages continue on canary", (t) => {
  const repo = fixture(t)
  repo.intent("independent-intents", { "@deessejs/cli": "patch" })
  const git = (args) => spawnSync("git", args, { cwd: repo.root, encoding: "utf8" })
  assert.equal(git(["init", "--initial-branch=staging"]).status, 0)
  assert.equal(git(["config", "user.name", "fixture"]).status, 0)
  assert.equal(git(["config", "user.email", "fixture@example.test"]).status, 0)
  assert.equal(git(["add", "-A"]).status, 0)
  assert.equal(git(["commit", "-m", "initial independent intents"]).status, 0)

  prepareVersionPackages({ cwd: repo.root, stablePackages: ["@deessejs/cli"] })
  assert.equal(repo.version("cli"), "4.0.1")
  assert.equal(repo.version("ui"), "0.4.0")
  assert.equal(git(["add", "-A"]).status, 0)
  assert.equal(git(["commit", "-m", "merge graduated deesse version tree"]).status, 0)
  repo.intent("follow-up-independent-intents", { "@deessejs/cli": "patch", "@deessejs/ui": "patch" })
  assert.equal(git(["add", "-A"]).status, 0)
  assert.equal(git(["commit", "-m", "follow up after graduation"]).status, 0)

  const sourceSha = git(["rev-parse", "HEAD"]).stdout.trim()
  const preservedLaneTree = reconstructVersionTrees(sourceSha, {}, repo.root)
  prepareVersionPackages({ cwd: repo.root })
  assert.equal(git(["add", "-A"]).status, 0)
  assert.equal(preservedLaneTree, git(["write-tree"]).stdout.trim())
  assert.equal(repo.version("cli"), "4.0.2")
  assert.equal(repo.version("ui"), "0.4.1-canary.0")
})

test("the branch guard reconstructs both canary and graduated trees from exact pnpm 12.30.0 source", (t) => {
  const repo = fixture(t)
  repo.intent("initial-cli-patch", { "@deessejs/cli": "patch" })
  repo.run(["version", "-r", "--filter", "@deessejs/cli"])
  repo.intent("follow-up-cli-patch", { "@deessejs/cli": "patch" })
  repo.run(["version", "-r", "--filter", "@deessejs/cli"])
  const git = (args) => spawnSync("git", args, { cwd: repo.root, encoding: "utf8" })
  assert.equal(git(["init", "--initial-branch=staging"]).status, 0)
  assert.equal(git(["config", "user.name", "fixture"]).status, 0)
  assert.equal(git(["config", "user.email", "fixture@example.test"]).status, 0)
  assert.equal(git(["add", "-A"]).status, 0)
  assert.equal(git(["commit", "-m", "version source"]).status, 0)
  const sourceSha = git(["rev-parse", "HEAD"]).stdout.trim()
  assert.equal(git(["checkout", "--detach", sourceSha]).status, 0)
  const canaryPlan = { canaryPackages: ["@deessejs/cli"], stablePackages: [] }
  const stablePlan = { canaryPackages: [], stablePackages: ["@deessejs/cli"] }
  const canaryCandidate = reconstructVersionTrees(sourceSha, canaryPlan, repo.root)
  const stableCandidate = reconstructVersionTrees(sourceSha, stablePlan, repo.root)

  prepareVersionPackages({ cwd: repo.root, ...canaryPlan })
  assert.equal(git(["add", "-A"]).status, 0)
  const canaryTree = git(["write-tree"]).stdout.trim()
  assert.equal(canaryCandidate, canaryTree)

  assert.equal(git(["reset", "--hard", sourceSha]).status, 0)
  assert.equal(git(["clean", "-fd"]).status, 0)
  prepareVersionPackages({ cwd: repo.root, ...stablePlan })
  assert.equal(git(["add", "-A"]).status, 0)
  const graduatedTree = git(["write-tree"]).stdout.trim()
  assert.equal(stableCandidate, graduatedTree)
  assert.equal(JSON.parse(readFileSync(path.join(repo.root, "packages/cli/package.json"), "utf8")).version, "4.0.1")
})

test("the pull request validator accepts a current replay and rejects a tampered ledger tree", (t) => {
  const repo = fixture(t)
  const git = (args, options = {}) => {
    const result = spawnSync("git", args, { cwd: repo.root, encoding: "utf8", ...options })
    assert.equal(result.status, 0, result.stderr)
    return result.stdout.trim()
  }
  git(["init", "--initial-branch=staging"])
  git(["config", "user.name", "fixture"])
  git(["config", "user.email", "fixture@example.test"])
  repo.intent("validator-cli-patch", { "@deessejs/cli": "patch" })
  git(["add", "-A"])
  git(["commit", "-m", "version source"])
  const sourceSha = git(["rev-parse", "HEAD"])

  const plan = { canaryPackages: ["@deessejs/cli"], stablePackages: [] }
  prepareVersionPackages({ cwd: repo.root, ...plan })
  git(["add", "-A"])
  const commitVersionTree = () => {
    const tree = git(["write-tree"])
    const result = spawnSync("git", ["commit-tree", tree, "-p", sourceSha], {
      cwd: repo.root,
      encoding: "utf8",
      input: [
        "generated release tree",
        "",
        `Version-Packages-Source: ${sourceSha}`,
        "Version-Packages-Canary: @deessejs/cli",
        "Version-Packages-Stable: ",
        `Version-Packages-Start: ${sourceSha}`,
        "",
      ].join("\n"),
    })
    assert.equal(result.status, 0, result.stderr)
    return result.stdout.trim()
  }

  const validHeadSha = commitVersionTree()
  const candidate = {
    repository: "deessejs/deessejs",
    headRepository: "deessejs/deessejs",
    headRef: "automation/version-packages",
    baseRef: "staging",
    remoteHeadSha: validHeadSha,
    currentStagingSha: sourceSha,
    repositoryRoot: repo.root,
  }
  assert.deepEqual(
    validateVersionPackagesPullRequest({ ...candidate, headSha: validHeadSha }),
    { commits: 1, headSha: validHeadSha, latestSourceSha: sourceSha },
  )

  const ledgerPath = path.join(repo.root, ".changeset/ledger.yaml")
  writeFileSync(ledgerPath, `${readFileSync(ledgerPath, "utf8")}forged: true\n`)
  git(["add", "-A"])
  const tamperedHeadSha = commitVersionTree()
  assert.throws(
    () => validateVersionPackagesPullRequest({ ...candidate, headSha: tamperedHeadSha, remoteHeadSha: tamperedHeadSha }),
    /does not match a complete pnpm release reconstruction/,
  )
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
  repo.intent("guard-cli", { "@deessejs/cli": "minor" })
  git(["add", "-A"])
  git(["commit", "-m", "release source"])
  const sourceSha = git(["rev-parse", "HEAD"])
  const reconstructedTrees = [reconstructVersionTrees(sourceSha, { canaryPackages: ["@deessejs/cli"] }, repo.root)]

  prepareVersionPackages({ cwd: repo.root, canaryPackages: ["@deessejs/cli"] })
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
      input: `forged release\n\nVersion-Packages-Source: ${sourceSha}\nVersion-Packages-Canary: @deessejs/cli\nVersion-Packages-Stable: \nVersion-Packages-Bootstrap: ${baselineSha}\n`,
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

test("the branch guard reconstructs a selected UI canary independently of the CLI", (t) => {
  const repo = fixture(t)
  repo.intent("guard-ui", { "@deessejs/ui": "minor" })
  const cliManifestPath = path.join(repo.root, "packages/cli/package.json")
  const cliManifest = JSON.parse(readFileSync(cliManifestPath, "utf8"))
  cliManifest.name = "@fixture/other-cli"
  writeFileSync(cliManifestPath, `${JSON.stringify(cliManifest, null, 2)}\n`)
  const git = (args) => spawnSync("git", args, { cwd: repo.root, encoding: "utf8" })
  assert.equal(git(["init", "--initial-branch=staging"]).status, 0)
  assert.equal(git(["config", "user.name", "fixture"]).status, 0)
  assert.equal(git(["config", "user.email", "fixture@example.test"]).status, 0)
  assert.equal(git(["add", "-A"]).status, 0)
  assert.equal(git(["commit", "-m", "stable source without canary"]).status, 0)

  const sourceSha = git(["rev-parse", "HEAD"]).stdout.trim()
  const plan = { canaryPackages: ["@deessejs/ui"] }
  const trees = reconstructVersionTrees(sourceSha, plan, repo.root)

  prepareVersionPackages({ cwd: repo.root, ...plan })
  assert.equal(git(["add", "-A"]).status, 0)
  assert.equal(trees, git(["write-tree"]).stdout.trim())
})

test("the branch guard reconstructs a new CLI minor on canary and after graduation", (t) => {
  const repo = fixture(t)
  repo.intent("initial-cli-patch", { "@deessejs/cli": "patch" })
  repo.run(["version", "-r", "--filter", "@deessejs/cli"])
  repo.intent("follow-up-cli-patch", { "@deessejs/cli": "patch" })
  repo.run(["version", "-r", "--filter", "@deessejs/cli"])
  repo.intent("new-cli-minor", { "@deessejs/cli": "minor" })
  const git = (args) => spawnSync("git", args, { cwd: repo.root, encoding: "utf8" })
  assert.equal(git(["init", "--initial-branch=staging"]).status, 0)
  assert.equal(git(["config", "user.name", "fixture"]).status, 0)
  assert.equal(git(["config", "user.email", "fixture@example.test"]).status, 0)
  assert.equal(git(["add", "-A"]).status, 0)
  assert.equal(git(["commit", "-m", "canary source with new minor intent"]).status, 0)

  const sourceSha = git(["rev-parse", "HEAD"]).stdout.trim()
  const canaryPlan = { canaryPackages: ["@deessejs/cli"], stablePackages: [] }
  const stablePlan = { canaryPackages: [], stablePackages: ["@deessejs/cli"] }
  const canaryCandidate = reconstructVersionTrees(sourceSha, canaryPlan, repo.root)
  const stableCandidate = reconstructVersionTrees(sourceSha, stablePlan, repo.root)

  prepareVersionPackages({ cwd: repo.root, ...canaryPlan })
  assert.equal(git(["add", "-A"]).status, 0)
  const canaryTree = git(["write-tree"]).stdout.trim()
  assert.equal(canaryCandidate, canaryTree)
  assert.equal(
    JSON.parse(readFileSync(path.join(repo.root, "packages/cli/package.json"), "utf8")).version,
    "4.1.0-canary.0",
  )
  assert.match(readFileSync(path.join(repo.root, ".changeset/ledger.yaml"), "utf8"), /new-cli-minor/)

  assert.equal(git(["reset", "--hard", sourceSha]).status, 0)
  assert.equal(git(["clean", "-fd"]).status, 0)
  prepareVersionPackages({ cwd: repo.root, stablePackages: ["@deessejs/cli"] })
  assert.equal(git(["add", "-A"]).status, 0)
  assert.equal(stableCandidate, git(["write-tree"]).stdout.trim())
  assert.equal(
    JSON.parse(readFileSync(path.join(repo.root, "packages/cli/package.json"), "utf8")).version,
    "4.1.0",
  )
})

test("release artifact validation rejects stable runtime, optional, peer, and bundled canary-only ranges", (t) => {
  const root = mkdtempSync(path.join(os.tmpdir(), "pnpm-release-artifact-"))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const writeTarball = (name, version, dependencies = {}, metadata = {}) => {
    const packageRoot = path.join(root, "package")
    mkdirSync(packageRoot, { recursive: true })
    const { bundledVersions = {}, ...manifestMetadata } = metadata
    writeFileSync(path.join(packageRoot, "package.json"), JSON.stringify({ name, version, dependencies, ...manifestMetadata }))
    for (const [bundledName, bundledVersion] of Object.entries(bundledVersions)) {
      const bundledPath = path.join(packageRoot, "node_modules", bundledName)
      mkdirSync(bundledPath, { recursive: true })
      writeFileSync(path.join(bundledPath, "package.json"), JSON.stringify({ name: bundledName, version: bundledVersion }))
    }
    const filename = `${name.replace(/^@/, "").replace("/", "-")}-${version}.tgz`
    const result = spawnSync("tar", ["-czf", path.join(root, filename), "-C", root, "package"], { encoding: "utf8" })
    assert.equal(result.status, 0, result.stderr)
    rmSync(packageRoot, { recursive: true, force: true })
  }
  const verify = () => spawnSync(
    process.execPath,
    [new URL("./verify-release-artifacts.mjs", import.meta.url).pathname, root, "a".repeat(40)],
    { encoding: "utf8" },
  )
  const cases = [
    { dependencies: { "@deessejs/cli": "4.1.0-canary.0" } },
    { optionalDependencies: { "@deessejs/cli": "4.1.0-canary.0" } },
    { peerDependencies: { "@deessejs/cli": "4.1.0-canary.0" } },
    { dependencies: { "@deessejs/cli": "4.1.0-canary.0" }, bundleDependencies: ["@deessejs/cli"] },
  ]
  for (const [index, sections] of cases.entries()) {
    rmSync(root, { recursive: true, force: true })
    mkdirSync(root, { recursive: true })
    writeTarball("@deessejs/cli", "4.1.0-canary.0")
    const { bundleDependencies, ...dependencies } = sections
    writeTarball("@deessejs/ui", "0.5.0", dependencies.dependencies ?? {}, {
      ...Object.fromEntries(Object.entries(dependencies).filter(([key]) => key !== "dependencies")),
      ...(bundleDependencies
        ? { bundleDependencies, bundledVersions: { "@deessejs/cli": "4.1.0-canary.0" } }
        : {}),
    })
    const result = verify()
    assert.notEqual(result.status, 0, `case ${index} unexpectedly passed`)
    assert.match(result.stderr, /Stable @deessejs\/ui .*canary|Stable @deessejs\/ui declares prerelease range/)
  }
})

test("release artifact manifests use deterministic package ordering", (t) => {
  const root = mkdtempSync(path.join(os.tmpdir(), "pnpm-release-artifact-order-"))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const [name, version] of [["@deessejs/ui", "0.5.0"], ["@deessejs/cli", "4.1.0"]]) {
    const packageRoot = path.join(root, "package")
    mkdirSync(packageRoot, { recursive: true })
    writeFileSync(path.join(packageRoot, "package.json"), JSON.stringify({ name, version }))
    const filename = `${name.replace(/^@/, "").replace("/", "-")}-${version}.tgz`
    const result = spawnSync("tar", ["-czf", path.join(root, filename), "-C", root, "package"], { encoding: "utf8" })
    assert.equal(result.status, 0, result.stderr)
    rmSync(packageRoot, { recursive: true, force: true })
  }
  const result = spawnSync(
    process.execPath,
    [new URL("./verify-release-artifacts.mjs", import.meta.url).pathname, root, "a".repeat(40)],
    { encoding: "utf8" },
  )
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(
    JSON.parse(result.stdout).artifacts.map((item) => item.name),
    ["@deessejs/cli", "@deessejs/ui"],
  )
})

test("release publication rejects unavailable dependency ranges before publishing", () => {
  const checked = []
  assert.throws(
    () => verifyPublishedDependencies(
      {
        name: "deesse",
        version: "1.1.0",
        dependencies: { "@deessejs/ui": "^99.0.0" },
      },
      (name, range) => {
        checked.push(`${name}@${range}`)
        throw new Error("registry range not found")
      },
    ),
    /Required published dependency @deessejs\/ui@\^99\.0\.0 is unavailable for deesse@1\.1\.0/,
  )
  assert.deepEqual(checked, ["@deessejs/ui@^99.0.0"])
  assert.doesNotThrow(() => verifyPublishedDependencies(
    {
      name: "deesse",
      version: "1.1.0",
      dependencies: { "@deessejs/ui": "^99.0.0", "@deessejs/cli": "^4.0.0" },
      optionalDependencies: ["@deessejs/ui"],
      bundledDependencies: ["@deessejs/cli"],
    },
    () => { throw new Error("not available from registry") },
  ))
})

test("release publication accepts only successful artifact runs dispatched from protected release refs", () => {
  const headSha = "a".repeat(40)
  for (const branch of ["staging", "main"]) {
    assert.equal(
      verifyReleaseArtifactRun({
        event: "workflow_dispatch",
        conclusion: "success",
        path: `.github/workflows/release-artifacts.yml@refs/heads/${branch}`,
        head_branch: branch,
        head_sha: headSha,
      }),
      headSha,
    )
  }
  const validRun = {
    event: "workflow_dispatch",
    conclusion: "success",
    path: ".github/workflows/release-artifacts.yml@refs/heads/staging",
    head_branch: "staging",
    head_sha: headSha,
  }
  for (const override of [
    { head_branch: "feature/unsafe" },
    { path: ".github/workflows/release-artifacts.yml@refs/heads/feature/unsafe" },
    { path: ".github/workflows/release.yml@refs/heads/staging" },
    { conclusion: "failure" },
    { event: "pull_request" },
    { head_sha: "not-a-commit" },
  ]) {
    assert.throws(() => verifyReleaseArtifactRun({ ...validRun, ...override }))
  }
})
