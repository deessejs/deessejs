import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { ManagedDatabaseViewer } from "@/components/organizations/projects/managed-database/managed-database-viewer-panel.tsx"
import type { ManagedDatabaseViewerState } from "@/hooks/projects/use-managed-database-viewer"

type QueryState = { data?: unknown; isLoading: boolean; isError: boolean }

function viewWith({
  schemas,
  tables,
  rows,
}: {
  schemas: QueryState
  tables: QueryState
  rows: QueryState
}): ManagedDatabaseViewerState {
  const schemaData = schemas.data as
    | { schemas: { schemaName: string }[] }
    | undefined
  const tableData = tables.data as
    | { tables: { tableName: string; tableType: string }[] }
    | undefined
  const schemaNames =
    schemaData?.schemas.map(({ schemaName }) => schemaName) ?? []
  const tableItems = tableData?.tables ?? []
  return {
    schemas,
    tables,
    rows,
    schema: schemaNames[0] ?? "",
    table: tableItems[0]?.tableName ?? "",
    schemaNames,
    visibleSchemas: schemaNames,
    visibleTables: tableItems,
    search: "",
    setSearch: () => undefined,
    page: 0,
    setPage: () => undefined,
    chooseSchema: () => undefined,
    chooseTable: () => undefined,
  } as unknown as ManagedDatabaseViewerState
}

function renderViewer(queries: {
  schemas: QueryState
  tables: QueryState
  rows: QueryState
}) {
  return renderToStaticMarkup(
    createElement(ManagedDatabaseViewer, { view: viewWith(queries) })
  )
}

const loading: QueryState = { data: undefined, isLoading: true, isError: false }
const failed: QueryState = { data: undefined, isLoading: false, isError: true }
const idle: QueryState = { data: undefined, isLoading: false, isError: false }
const schemasReady: QueryState = {
  data: { schemas: [{ schemaName: "public" }] },
  isLoading: false,
  isError: false,
}
const tablesReady: QueryState = {
  data: { tables: [{ tableName: "sample", tableType: "BASE TABLE" }] },
  isLoading: false,
  isError: false,
}

describe("ManagedDatabaseViewer states", () => {
  it("announces schema loading and metadata failures", () => {
    expect(
      renderViewer({ schemas: loading, tables: loading, rows: loading })
    ).toContain("Loading schemas…")
    expect(
      renderViewer({ schemas: failed, tables: idle, rows: idle })
    ).toContain("Schemas could not be loaded.")
  })

  it("renders row errors, empty tables, and synthetic rows with column types", () => {
    expect(
      renderViewer({
        schemas: schemasReady,
        tables: tablesReady,
        rows: failed,
      })
    ).toContain("Rows could not be loaded")

    expect(
      renderViewer({
        schemas: schemasReady,
        tables: tablesReady,
        rows: {
          data: {
            columns: [{ name: "label", type: "text" }],
            rows: [],
            page: 0,
            pageSize: 50,
            hasMore: false,
            stableOrdering: true,
          },
          isLoading: false,
          isError: false,
        },
      })
    ).toContain("This table is empty")

    const markup = renderViewer({
      schemas: schemasReady,
      tables: tablesReady,
      rows: {
        data: {
          columns: [{ name: "label", type: "text" }],
          rows: [{ label: "synthetic-row" }],
          page: 0,
          pageSize: 50,
          hasMore: false,
          stableOrdering: false,
        },
        isLoading: false,
        isError: false,
      },
    })
    expect(markup).toContain("synthetic-row")
    expect(markup).toContain("Page order is not stable")
    expect(markup).toContain("text")
  })
})
