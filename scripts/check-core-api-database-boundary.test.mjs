import assert from "node:assert/strict"
import test from "node:test"
import { inspectApiManifest, inspectSource } from "./check-core-api-database-boundary.mjs"

const root = process.cwd()

function inspect(packageName, filePath, source) {
  return inspectSource(source, filePath, packageName, { root })
}

test("Core accepts named query entrypoints and their types", () => {
  assert.deepEqual(
    inspect(
      "core",
      "packages/core/src/templates/catalog.ts",
      'import { listTemplates } from "@workspace/database/queries/template/catalog";\nimport type { TemplateRow } from "@workspace/database/queries/template/catalog";'
    ),
    []
  )
})

test("Core rejects raw clients, schema, internal paths, and query namespaces", () => {
  const fixtures = [
    'import { db } from "@workspace/database"',
    'import type { Database } from "@workspace/database"',
    'import { user } from "@workspace/database/schema"',
    'import { db } from "@workspace/database/src/client.js"',
    'import { db } from "packages/database/src/index.js"',
    'import * as templateQueries from "@workspace/database/queries/template/catalog"',
    'import { listTemplates } from "@workspace/database/queries/template/../catalog"',
    'import { listTemplates } from "@workspace/database/queries/template//catalog"',
    'import { listTemplates as query } from "@workspace/database/queries/template/catalog"; export { query as listPublicTemplates }',
    'import { listTemplates as query } from "@workspace/database/queries/template/catalog"; const localAlias = query; export { localAlias }',
    'export { db } from "@workspace/database"',
    'export * from "../../database/src/index.js"',
    'const database = await import("@workspace/database")',
    'const suffix = "database"; const database = await import("@workspace/" + suffix)',
    'const database = require("@workspace/database/src/client.js")',
    'const load = require; load("@workspace/database")',
    'const first = require; const load = first; load("@workspace/database")',
    'const load = require; load(prefix + suffix)',
    'import postgres from "postgres"',
    'import { eq } from "drizzle-orm"',
  ]

  for (const source of fixtures) {
    assert.equal(inspect("core", "packages/core/src/fixture.ts", source).length, 1, source)
  }
})

test("API rejects all database workspace imports including named query and type imports", () => {
  const fixtures = [
    'import { listTemplates } from "@workspace/database/queries/template/catalog"',
    'import type { TemplateRow } from "@workspace/database/queries/template/catalog"',
    'import * as queries from "@workspace/database/queries/template/catalog"',
    'import { db } from "@workspace/database"',
    'import { schema } from "@workspace/database/schema"',
    'export * from "../../database/src/index.js"',
    'const database = await import("@workspace/database/queries/template/catalog")',
    'const suffix = "database"; const database = await import("@workspace/" + suffix)',
    'const database = require("packages/database/src/index.js")',
    'const load = require; load("@workspace/database")',
    'const first = require; const load = first; load("@workspace/database")',
    'const load = require; load(prefix + suffix)',
    'import { eq } from "drizzle-orm"',
  ]

  for (const source of fixtures) {
    assert.equal(inspect("api", "packages/api/src/fixture.ts", source).length, 1, source)
  }
})

test("API manifest rejects direct and aliased database workspace dependencies", () => {
  assert.deepEqual(
    inspectApiManifest({ dependencies: { "@workspace/core": "workspace:*" } }),
    []
  )

  const fixtures = [
    { dependencies: { "@workspace/database": "workspace:*" } },
    { devDependencies: { "@workspace/database": "workspace:*" } },
    { optionalDependencies: { database: "workspace:@workspace/database@*" } },
    { peerDependencies: { database: "npm:@workspace/database@1.0.0" } },
  ]

  for (const manifest of fixtures) {
    assert.equal(inspectApiManifest(manifest).length, 1, JSON.stringify(manifest))
  }
})

test("the customer-managed Neon database driver remains scoped outside application persistence", () => {
  assert.deepEqual(
    inspect("core", "packages/core/src/managed-databases/neon.ts", 'import postgres from "postgres"'),
    []
  )
  assert.equal(
    inspect("core", "packages/core/src/managed-databases/neon.ts", 'import { db } from "@workspace/database"').length,
    1
  )
})
