import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import test from "node:test"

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
