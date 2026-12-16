import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { test } from "node:test"
import {
  checkStorybookGraph,
  collectStorybookRoots,
  FORBIDDEN_PACKAGES,
  FORBIDDEN_PATHS,
  readStorybookAliases,
} from "../scripts/storybook-api-guard.mjs"

const testDir = path.dirname(fileURLToPath(import.meta.url))
const fixtures = path.join(testDir, "guard-fixtures")
const repoRoot = path.resolve(testDir, "..", "..", "..")
const fixtureRoot = (name, file) => [path.join(fixtures, name, file)]

function workspacePackageNames() {
  return ["apps", "packages"].flatMap((dir) =>
    readdirSync(path.join(repoRoot, dir), { withFileTypes: true }).flatMap(
      (entry) => {
        const manifest = path.join(repoRoot, dir, entry.name, "package.json")
        return existsSync(manifest)
          ? [JSON.parse(readFileSync(manifest, "utf8")).name]
          : []
      }
    )
  )
}

test("the real Storybook graph has no forbidden import", () => {
  const result = checkStorybookGraph({
    roots: collectStorybookRoots(),
    aliases: readStorybookAliases(),
  })
  assert.deepEqual(result.violations, [])
  assert.ok(
    result.visited.includes("apps/web/src/components/footers/app-footer.tsx"),
    "the footer must be part of the walked graph"
  )
})

test("the guard fails a forbidden module reached through two intermediate modules", () => {
  const result = checkStorybookGraph({
    roots: fixtureRoot("indirect", "indirect.stories.tsx"),
  })
  const [violation] = result.violations
  assert.ok(violation, "expected a violation")
  assert.match(violation.message, /@workspace\/api\/client\/web/)
  assert.match(
    violation.chain,
    /indirect\.stories\.tsx -> .*leaky-card\.tsx -> .*client-helper\.ts/
  )
})

test("the guard fails a direct forbidden import", () => {
  const result = checkStorybookGraph({
    roots: fixtureRoot("direct", "direct.stories.tsx"),
  })
  assert.equal(result.violations.length, 1)
  assert.match(result.violations[0].message, /@workspace\/deesse/)
})

test("the guard fails a forbidden re-export", () => {
  const result = checkStorybookGraph({
    roots: fixtureRoot("reexport", "reexport.stories.tsx"),
  })
  assert.equal(result.violations.length, 1)
  assert.match(result.violations[0].chain, /barrel\.ts/)
  assert.match(result.violations[0].message, /@workspace\/deesse/)
})

test("the guard fails first-party storage and its provider SDK", () => {
  const result = checkStorybookGraph({
    roots: fixtureRoot("first-party-storage", "storage.stories.tsx"),
  })
  const messages = result.violations.map((violation) => violation.message)
  assert.equal(messages.length, 2)
  assert.ok(messages.some((message) => /@workspace\/storage/.test(message)))
  assert.ok(messages.some((message) => /@aws-sdk\/client-s3/.test(message)))
})

test("the guard fails the product MCP server package", () => {
  const result = checkStorybookGraph({
    roots: fixtureRoot("product-mcp", "mcp.stories.tsx"),
  })
  assert.equal(result.violations.length, 1)
  assert.match(result.violations[0].message, /@workspace\/mcp/)
})

test("every forbidden path and workspace package still exists in the repository", () => {
  const stalePaths = FORBIDDEN_PATHS.filter(
    (prefix) =>
      ![prefix, `${prefix}.ts`, `${prefix}.tsx`].some((candidate) =>
        existsSync(path.join(repoRoot, candidate))
      )
  )
  assert.deepEqual(stalePaths, [])

  const names = new Set(workspacePackageNames())
  const staleWorkspacePackages = FORBIDDEN_PACKAGES.filter(
    (name) =>
      name.startsWith("@workspace/") &&
      !names.has(name.split("/").slice(0, 2).join("/"))
  )
  assert.deepEqual(staleWorkspacePackages, [])
})

test("type-only imports are reported and not treated as violations", () => {
  const result = checkStorybookGraph({
    roots: fixtureRoot("type-only", "typed.stories.tsx"),
  })
  assert.deepEqual(result.violations, [])
  assert.equal(result.typeOnlyImports.length, 1)
  assert.equal(result.typeOnlyImports[0].specifier, "@workspace/api")
})

test("the guard fails imports it cannot follow", () => {
  const result = checkStorybookGraph({
    roots: fixtureRoot("unsupported", "dynamic.stories.tsx"),
  })
  assert.equal(result.violations.length, 1)
  assert.match(result.violations[0].message, /non-literal specifier/)
})
