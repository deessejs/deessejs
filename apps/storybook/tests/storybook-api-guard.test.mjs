import assert from "node:assert/strict"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { test } from "node:test"
import {
  checkStorybookGraph,
  collectStorybookRoots,
  readStorybookAliases,
} from "../scripts/storybook-api-guard.mjs"

const fixtures = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "guard-fixtures"
)
const fixtureRoot = (name, file) => [path.join(fixtures, name, file)]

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
  assert.match(result.violations[0].message, /@workspace\/auth/)
})

test("the guard fails a forbidden re-export", () => {
  const result = checkStorybookGraph({
    roots: fixtureRoot("reexport", "reexport.stories.tsx"),
  })
  assert.equal(result.violations.length, 1)
  assert.match(result.violations[0].chain, /barrel\.ts/)
  assert.match(result.violations[0].message, /@workspace\/auth/)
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
