import { beforeEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({
  primaryKey: true,
  columns: [
    { columnName: "id", dataType: "integer" },
    { columnName: "label", dataType: "text" },
  ],
  rows: [
    { id: 1, label: "synthetic-a" },
    { id: 2, label: "synthetic-b" },
    { id: 3, label: "synthetic-c" },
  ] as Record<string, unknown>[],
  statements: [] as { query: string; parameters: unknown[] }[],
  transferredRows: [] as Record<string, unknown>[],
  transferredBytes: 0,
}))

function safeSyntheticPage(
  rows: Record<string, unknown>[],
  limit: number,
  offset: number,
  pageSize: number,
  maxBytes: number
) {
  let cumulativeBytes = 0
  return rows.slice(offset, offset + limit).map((row, index) => {
    const sqlRow = Object.fromEntries(
      Object.entries(row).map(([key, value]) => [
        key,
        Buffer.isBuffer(value) ? `\\x${value.toString("hex")}` : value,
      ])
    )
    const byteaAdjustment = Object.values(row)
      .filter(Buffer.isBuffer)
      .reduce((total, value) => total + value.length * 2 + 32, 0)
    cumulativeBytes +=
      Buffer.byteLength(
        JSON.stringify(sqlRow, (_key, value: unknown) =>
          typeof value === "bigint" ? value.toString() : value
        ),
        "utf8"
      ) + byteaAdjustment
    const rowNumber = index + 1
    const pageBytes = cumulativeBytes + rowNumber + 1
    const lookahead = rowNumber > pageSize
    const overflow = !lookahead && pageBytes > maxBytes
    const transferred =
      lookahead || pageBytes > maxBytes
        ? Object.fromEntries(Object.keys(row).map((key) => [key, null]))
        : row
    return {
      ...transferred,
      __ds_viewer_0_resultRowNumber: rowNumber,
      __ds_viewer_0_overflow: overflow,
    }
  })
}

vi.mock("postgres", () => ({
  default: () => {
    const sql = (strings: TemplateStringsArray, ..._values: unknown[]) => {
      const query = strings.join("?")
      if (query.includes("information_schema.columns")) {
        return Promise.resolve(state.columns)
      }
      if (query.includes("from pg_index")) {
        return Promise.resolve(state.primaryKey ? [{ columnName: "id" }] : [])
      }
      return Promise.resolve([])
    }
    Object.assign(sql, {
      unsafe: (query: string, parameters: unknown[]) => {
        state.statements.push({ query, parameters })
        const [limit, offset, pageSize, maxBytes] = parameters as [
          number,
          number,
          number,
          number,
        ]
        const result = safeSyntheticPage(
          state.rows,
          limit,
          offset,
          pageSize,
          maxBytes
        )
        state.transferredRows = result
        state.transferredBytes = Buffer.byteLength(
          JSON.stringify(result),
          "utf8"
        )
        return Promise.resolve(result)
      },
      end: () => Promise.resolve(),
    })
    return sql
  },
}))

import { selectDatabaseRows } from "../../src/adapters/managed-databases/neon.js"

describe("selectDatabaseRows", () => {
  beforeEach(() => {
    state.primaryKey = true
    state.columns = [
      { columnName: "id", dataType: "integer" },
      { columnName: "label", dataType: "text" },
    ]
    state.rows = [
      { id: 1, label: "synthetic-a" },
      { id: 2, label: "synthetic-b" },
      { id: 3, label: "synthetic-c" },
    ]
    state.statements = []
    state.transferredRows = []
    state.transferredBytes = 0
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
    expect(state.statements[0]?.query).toContain('order by "id"')
    expect(state.statements[0]?.query).toContain("limit $1 offset $2")
    expect(state.statements[0]?.query).toContain(
      'case when "__ds_viewer_0_rowNumber" <= $3'
    )
    expect(state.statements[0]?.query).toContain(
      "octet_length(row_to_json(viewer_row)::text)::bigint"
    )
    expect(state.statements[0]?.parameters).toEqual([26, 0, 25, 1_000_000])
    expect(state.statements[1]?.parameters).toEqual([26, 25, 25, 1_000_000])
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
    expect(state.statements[0]?.query).toContain(
      'from "sales""west"."odd""table"'
    )
    expect(state.statements[0]?.parameters).toEqual([51, 0, 50, 1_000_000])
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
    expect(state.transferredRows[0]?.label).toBeNull()
    expect(state.transferredBytes).toBeLessThan(1_000_000)
  })

  it("rejects an oversized page without transferring rows past the byte budget", async () => {
    state.rows = Array.from({ length: 4 }, (_, index) => ({
      id: index + 1,
      label: "x".repeat(350_000),
    }))

    await expect(
      selectDatabaseRows("synthetic", "public", "large_page", 0, 50)
    ).rejects.toThrow("Table response is too large")
    expect(state.transferredRows[2]?.label).toBeNull()
    expect(state.transferredBytes).toBeLessThan(1_000_000)
  })

  it("bounds bytea using its larger Buffer JSON representation before transfer", async () => {
    state.columns = [
      { columnName: "id", dataType: "integer" },
      { columnName: "payload", dataType: "bytea" },
    ]
    state.rows = [{ id: 1, payload: Buffer.alloc(300_000, 7) }]

    await expect(
      selectDatabaseRows("synthetic", "public", "binary", 0, 50)
    ).rejects.toThrow("Table response is too large")
    expect(state.statements[0]?.query).toContain(
      'octet_length(viewer_row."payload")'
    )
    expect(state.transferredRows[0]?.payload).toBeNull()
    expect(state.transferredBytes).toBeLessThan(1_000_000)
  })
})
