import assert from "node:assert/strict"
import { mkdir, rm, writeFile } from "node:fs/promises"
import { spawnSync } from "node:child_process"
import { describe, it } from "node:test"
import { fileURLToPath } from "node:url"
import { join, dirname } from "node:path"

const root = fileURLToPath(new URL("../..", import.meta.url))
const fixtureRoot = `apps/no-dynamic-import-fixture-${process.pid}`
const rejected = "Runtime dynamic import() is not allowed in first-party source"

function lint(relativePath, source) {
  return { relativePath: join(fixtureRoot, relativePath), source }
}

async function run(fixtures) {
  for (const fixture of fixtures) {
    await mkdir(dirname(join(root, fixture.relativePath)), { recursive: true })
    await writeFile(join(root, fixture.relativePath), fixture.source)
  }
  try {
    // oxlint-disable-next-line sonarjs/no-os-command-from-path -- pnpm is the locked package manager set up by the repo and CI workflow.
    const result = spawnSync("pnpm", ["exec", "oxlint", "--config", ".oxlintrc.json", ...fixtures.map((fixture) => fixture.relativePath)], {
      cwd: root,
      encoding: "utf8",
    })
    return { status: result.status, output: `${result.stdout}${result.stderr}` }
  } finally {
    await rm(join(root, fixtureRoot), { recursive: true, force: true })
  }
}

describe("no runtime dynamic import in first-party source", () => {
  it("rejects a runtime import() in first-party source", async () => {
    const fixture = lint("src/dynamic.ts", "export async function load() {\n  return await import(\"node:path\")\n}\n")
    const result = await run([fixture])
    assert.notEqual(result.status, 0)
    assert.ok(result.output.includes(rejected), result.output)
  })

  it("allows a static import", async () => {
    const fixture = lint("src/static.ts", "import { join } from \"node:path\"\nexport const joined = join(\"a\", \"b\")\n")
    const result = await run([fixture])
    assert.equal(result.status, 0, result.output)
  })

  it("allows an import type declaration", async () => {
    const fixture = lint("src/type-only.ts", "import type { ParsedPath } from \"node:path\"\nexport type Parsed = ParsedPath\n")
    const result = await run([fixture])
    assert.equal(result.status, 0, result.output)
  })

  it("allows an import() type position", async () => {
    const fixture = lint("src/type-position.ts", "export type Parsed = import(\"node:path\").ParsedPath\n")
    const result = await run([fixture])
    assert.equal(result.status, 0, result.output)
  })

  it("does not apply the rule to test files", async () => {
    const fixture = lint("tests/dynamic.test.ts", "export async function load() {\n  return await import(\"node:path\")\n}\n")
    const result = await run([fixture])
    assert.equal(result.status, 0, result.output)
  })
})
