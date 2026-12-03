import { beforeEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({
  primaryKey: true,
  rows: [
    { id: 1, label: "synthetic-a" },
    { id: 2, label: "synthetic-b" },
    { id: 3, label: "synthetic-c" },
  ] as Record<string, unknown>[],
  statements: [] as { query: string; parameters: unknown[] }[],
}))

vi.mock("postgres", () => ({
  default: () => {
    const sql = (strings: TemplateStringsArray, ..._values: unknown[]) => {
      const query = strings.join("?")
      if (query.includes("information_schema.columns")) {
        return Promise.resolve([
          { columnName: "id", dataType: "integer" },
          { columnName: "label", dataType: "text" },
        ])
      }
      if (query.includes("from pg_index")) {
        return Promise.resolve(state.primaryKey ? [{ columnName: "id" }] : [])
      }
      return Promise.resolve([])
    }
    Object.assign(sql, {
      unsafe: (query: string, parameters: unknown[]) => {
        state.statements.push({ query, parameters })
        const [limit, offset] = parameters as [number, number]
        return Promise.resolve(state.rows.slice(offset, offset + limit))
      },
      end: () => Promise.resolve(),
    })
    return sql
  },
}))

import { selectDatabaseRows } from "../../src/core/managed-databases/neon.js"

describe("selectDatabaseRows", () => {
  beforeEach(() => {
    state.primaryKey = true
    state.rows = [
      { id: 1, label: "synthetic-a" },
      { id: 2, label: "synthetic-b" },
      { id: 3, label: "synthetic-c" },
    ]
    state.statements = []
  })

  it("returns successive bounded pages ordered by primary key", async () => {
    state.rows = Array.from({ length: 60 }, (_, index) => ({
      id: index + 1,
      label: `synthetic-${index + 1}`,
    }))
    const first = await selectDatabaseRows(
      "synthetic",
      "public",
      "sample",
      0,
      25
    )
    const second = await selectDatabaseRows(
      "synthetic",
      "public",
      "sample",
      1,
      25
    )

    expect(first).toMatchObject({
      columns: [
        { name: "id", type: "integer" },
        { name: "label", type: "text" },
      ],
      rows: state.rows.slice(0, 25),
      page: 0,
      pageSize: 25,
      hasMore: true,
      stableOrdering: true,
    })
    expect(second.rows).toEqual(state.rows.slice(25, 50))
    expect(second.page).toBe(1)
    expect(state.statements[0]).toMatchObject({
      query:
        'select "id", "label" from "public"."sample" order by "id" limit $1 offset $2',
      parameters: [26, 0],
    })
    expect(state.statements[1]?.parameters).toEqual([26, 25])
  })

  it("trims the lookahead row and marks schemas without a primary key", async () => {
    state.primaryKey = false
    state.rows = Array.from({ length: 51 }, (_, index) => ({
      id: index + 1,
      label: `synthetic-${index + 1}`,
    }))

    const page = await selectDatabaseRows(
      "synthetic",
      'sales"west',
      'odd"table',
      0,
      50
    )

    expect(page.rows).toHaveLength(50)
    expect(page.hasMore).toBe(true)
    expect(page.stableOrdering).toBe(false)
    expect(state.statements[0]?.query).toBe(
      'select "id", "label" from "sales""west"."odd""table" limit $1 offset $2'
    )
    expect(state.statements[0]?.parameters).toEqual([51, 0])
  })

  it("returns an explicit empty page and rejects invalid bounds", async () => {
    state.rows = []
    await expect(
      selectDatabaseRows("synthetic", "public", "empty")
    ).resolves.toMatchObject({
      rows: [],
      hasMore: false,
    })
    await expect(
      selectDatabaseRows("synthetic", "public", "sample", -1)
    ).rejects.toThrow("Invalid table page")
    await expect(
      selectDatabaseRows("synthetic", "public", "sample", 0, 500)
    ).rejects.toThrow("Invalid table page size")
  })

  it("rejects a page whose serialized response exceeds the byte limit", async () => {
    state.rows = [{ id: 1, label: "x".repeat(1_000_001) }]

    await expect(
      selectDatabaseRows("synthetic", "public", "large", 0, 50)
    ).rejects.toThrow("Table response is too large")
  })
})
