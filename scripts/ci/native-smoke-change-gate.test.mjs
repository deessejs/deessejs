import assert from "node:assert/strict"
import test from "node:test"
import { classifyChangedPaths, resolveNativeWorkspaceClosure } from "./native-smoke-change-gate.mjs"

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
    assert.equal(classifyChangedPaths([file], workspaces).runMacos, false, file)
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

test("template inputs, workflow changes, renamed or deleted files run macOS", () => {
  for (const file of ["templates/base/package.json", ".github/workflows/release.yml", ".changeset/cli-release.md", "apps/cli/src/removed.ts"]) {
    assert.equal(classifyChangedPaths([file], workspaces).runMacos, true, file)
  }
})

test("missing comparison, unknown path and release events fail closed", () => {
  assert.equal(classifyChangedPaths([], workspaces).runMacos, true)
  assert.equal(classifyChangedPaths(["new-root-input.txt"], workspaces).runMacos, true)
  for (const event of ["dispatch", "merge queue", "push to main", "push to staging"]) {
    assert.equal(classifyChangedPaths(["apps/docs/README.md"], workspaces, { force: true }).runMacos, true, event)
  }
})

test("a diff containing one relevant path runs the full native smoke", () => {
  assert.equal(classifyChangedPaths(["apps/docs/README.md", "packages/contracts/src/index.ts"], workspaces).runMacos, true)
})
