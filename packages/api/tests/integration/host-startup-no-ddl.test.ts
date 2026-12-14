import postgres from "postgres"
import { describe, expect, it } from "vitest"
import { inject } from "vitest"

const POSTGRES_READY = inject("postgres:ready") === true

async function schemaSnapshot(sql: ReturnType<typeof postgres>) {
  const [relations, columns, constraints, indexes, types, sequences] = await Promise.all([
    sql`
      SELECT n.nspname, c.relname, c.relkind, c.relpersistence,
             c.relrowsecurity, c.relforcerowsecurity, c.reloptions
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
      ORDER BY n.nspname, c.relname
    `,
    sql`
      SELECT table_schema, table_name, column_name, ordinal_position,
             data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
      ORDER BY table_schema, table_name, ordinal_position
    `,
    sql`
      SELECT constraint_schema, table_name, constraint_name, constraint_type
      FROM information_schema.table_constraints
      WHERE constraint_schema NOT IN ('pg_catalog', 'information_schema')
      ORDER BY constraint_schema, table_name, constraint_name
    `,
    sql`
      SELECT schemaname, tablename, indexname, indexdef
      FROM pg_indexes
      WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
      ORDER BY schemaname, tablename, indexname
    `,
    sql`
      SELECT n.nspname AS schema_name, t.typname, t.typtype,
             array_agg(e.enumlabel ORDER BY e.enumsortorder)
               FILTER (WHERE e.enumlabel IS NOT NULL) AS enum_labels
      FROM pg_type t
      JOIN pg_namespace n ON n.oid = t.typnamespace
      LEFT JOIN pg_enum e ON e.enumtypid = t.oid
      WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
      GROUP BY n.nspname, t.typname, t.typtype
      ORDER BY n.nspname, t.typname
    `,
    sql`
      SELECT sequence_schema, sequence_name, data_type, start_value,
             minimum_value, maximum_value, increment
      FROM information_schema.sequences
      WHERE sequence_schema NOT IN ('pg_catalog', 'information_schema')
      ORDER BY sequence_schema, sequence_name
    `,
  ])

  return JSON.stringify({ relations, columns, constraints, indexes, types, sequences })
}

describe.skipIf(!POSTGRES_READY)("first-party host startup schema behavior", () => {
  it("keeps database schema unchanged across auth initialization and an ordinary request", async () => {
    const databaseUrl = process.env.DATABASE_URL
    if (!databaseUrl) throw new Error("An explicit disposable test database is required")
    const sql = postgres(databaseUrl, { max: 1, prepare: false })

    try {
      const before = await schemaSnapshot(sql)
      const { apiHost } = await import("../../src/host.js")
      const { getDeesse } = await import("@workspace/deesse")
      await getDeesse().auth.$context
      const health = await apiHost.request("/api/v1/health")

      expect(health.status).toBe(200)
      expect(await schemaSnapshot(sql)).toBe(before)
    } finally {
      await sql.end()
    }
  })
})
