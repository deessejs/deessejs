import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, renameSync, unlinkSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import test from "node:test"
import { classifyChangedPaths, collectChangedPaths, requiresFullCoverage, resolveNativeWorkspaceClosure } from "./native-smoke-change-gate.mjs"

const manifests = {
  "apps/cli/package.json": { name: "@deessejs/cli", devDependencies: { "@workspace/api": "workspace:*" } },
  "apps/create-deesse-app/package.json": { name: "create-deesse-app" },
  "packages/api/package.json": { name: "@workspace/api", dependencies: { "@workspace/core": "workspace:*" } },
  "packages/core/package.json": { name: "@workspace/core", dependencies: { "@workspace/contracts": "workspace:*" } },
  "packages/contracts/package.json": { name: "@workspace/contracts" },
  "packages/web-only/package.json": { name: "@workspace/web-only" },
}
const workspaces = resolveNativeWorkspaceClosure(manifests)

test("resolves runtime and build workspace dependency closure recursively", () => {
  assert.deepEqual([...workspaces].sort(), [
    "apps/cli",
    "apps/create-deesse-app",
    "packages/api",
    "packages/contracts",
    "packages/core",
  ])
})

test("docs and isolated web or backend paths are safe", () => {
  for (const file of ["apps/docs/content/start.mdx", "apps/web/src/page.tsx", "apps/app/src/server.ts", "packages/web-only/src/index.ts"]) {
    assert.equal(classifyChangedPaths([file], workspaces, { unrelatedWorkspaceRoots: ["packages/web-only"] }).runMacos, false, file)
  }
})

test("CLI, scaffolder, and transitive workspaces run macOS", () => {
  for (const file of ["apps/cli/src/index.ts", "apps/create-deesse-app/src/index.ts", "packages/core/src/index.ts"]) {
    assert.equal(classifyChangedPaths([file], workspaces).runMacos, true, file)
  }
})

test("lockfile, workspace, package and toolchain configuration run macOS", () => {
  for (const file of ["pnpm-lock.yaml", "pnpm-workspace.yaml", "package.json", "turbo.json", ".node-version"]) {
    assert.equal(classifyChangedPaths([file], workspaces).runMacos, true, file)
  }
})

test("template and example inputs, workflow changes, renamed or deleted files run macOS", () => {
  for (const file of ["templates/base/package.json", "examples/generator/template.ts", ".github/workflows/release.yml", ".changeset/cli-release.md", "apps/cli/src/removed.ts"]) {
    assert.equal(classifyChangedPaths([file], workspaces).runMacos, true, file)
  }
})

test("missing comparison and unknown paths fail closed", () => {
  assert.equal(classifyChangedPaths([], workspaces).runMacos, true)
  assert.equal(classifyChangedPaths(["new-root-input.txt"], workspaces).runMacos, true)
  assert.equal(classifyChangedPaths(["packages/unknown/src/index.ts"], workspaces).runMacos, true)
})

test("dispatch, merge queue and main or staging pushes always run full coverage", () => {
  for (const [event, ref] of [
    ["workflow_dispatch", "refs/heads/feature"],
    ["merge_group", "refs/heads/gh-readonly-queue/main/pr-1"],
    ["push", "refs/heads/main"],
    ["push", "refs/heads/staging"],
  ]) {
    assert.equal(requiresFullCoverage(event, ref), true, `${event} ${ref}`)
    assert.equal(classifyChangedPaths(["apps/docs/README.md"], workspaces, { force: true }).runMacos, true)
  }
  assert.equal(requiresFullCoverage("push", "refs/heads/feature"), false)
  assert.equal(requiresFullCoverage("pull_request", "refs/heads/staging"), false)
})

test("a diff containing one relevant path runs the full native smoke", () => {
  assert.equal(classifyChangedPaths(["apps/docs/README.md", "packages/contracts/src/index.ts"], workspaces).runMacos, true)
})

test("stacked pull request diffs retain inherited CLI changes against the target base", () => {
  const repo = makeGitFixture()
  try {
    const base = commitFixture(repo)
    git(repo, "checkout", "-b", "first-layer")
    writeFixture(repo, "apps/docs/guide.mdx", "docs change\n")
    const firstLayer = commitFixture(repo)
    git(repo, "checkout", "-b", "stacked-layer", firstLayer)
    writeFixture(repo, "apps/cli/src/command.ts", "export {}\n")
    const stackedHead = commitFixture(repo)

    const paths = collectChangedPaths(repo, base, stackedHead)
    assert.deepEqual(paths.sort(), ["apps/cli/src/command.ts", "apps/docs/guide.mdx"])
    assert.equal(classifyChangedPaths(paths, workspaces).runMacos, true)
  } finally {
    rmSync(repo, { recursive: true, force: true })
  }
})

test("Git diff exposes both paths for renames and source paths for deletions", () => {
  const repo = makeGitFixture()
  try {
    writeFixture(repo, "apps/cli/src/rename-me.ts", "export {}\n")
    writeFixture(repo, "apps/cli/src/delete-me.ts", "export {}\n")
    const base = commitFixture(repo)
    mkdirSync(path.join(repo, "apps/docs"), { recursive: true })
    renameSync(path.join(repo, "apps/cli/src/rename-me.ts"), path.join(repo, "apps/docs/moved.ts"))
    unlinkSync(path.join(repo, "apps/cli/src/delete-me.ts"))
    const head = commitFixture(repo)

    const paths = collectChangedPaths(repo, base, head)
    assert.deepEqual(paths.sort(), [
      "apps/cli/src/delete-me.ts",
      "apps/cli/src/rename-me.ts",
      "apps/docs/moved.ts",
    ])
    assert.equal(classifyChangedPaths(paths, workspaces).runMacos, true)
  } finally {
    rmSync(repo, { recursive: true, force: true })
  }
})

function makeGitFixture() {
  const repo = mkdtempSync(path.join(os.tmpdir(), "native-smoke-git-fixture-"))
  git(repo, "init", "-b", "main")
  git(repo, "config", "user.name", "CI fixture")
  git(repo, "config", "user.email", "ci-fixture@example.invalid")
  writeFixture(repo, "README.md", "fixture base\n")
  return repo
}

function writeFixture(repo, relativePath, content) {
  const file = path.join(repo, relativePath)
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, content)
}

function commitFixture(repo) {
  git(repo, "add", "--all")
  git(repo, "commit", "-m", "fixture commit")
  return git(repo, "rev-parse", "HEAD")
}

function git(repo, ...args) {
  return execFileSync("git", args, { cwd: repo, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim()
}
