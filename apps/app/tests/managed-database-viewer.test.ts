import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { useQueryMock } = vi.hoisted(() => ({ useQueryMock: vi.fn() }))

vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>()
  return { ...actual, useQuery: useQueryMock }
})

import { ManagedDatabaseViewer } from "@/app/(protected)/(workspace)/[organization_slug]/projects/[project_id]/databases/managed-database/managed-database-viewer"

function renderViewer() {
  return renderToStaticMarkup(
    createElement(ManagedDatabaseViewer, {
      projectId: "00000000-0000-4000-8000-000000000001",
      databaseId: "00000000-0000-4000-8000-000000000002",
      ready: true,
    })
  )
}

const schemasReady = {
  data: { schemas: [{ schemaName: "public" }] },
  isLoading: false,
  isError: false,
}
const tablesReady = {
  data: { tables: [{ tableName: "sample", tableType: "BASE TABLE" }] },
  isLoading: false,
  isError: false,
}

describe("ManagedDatabaseViewer states", () => {
  beforeEach(() => useQueryMock.mockReset())

  it("announces schema loading and metadata failures", () => {
    useQueryMock
      .mockReturnValueOnce({ data: undefined, isLoading: true, isError: false })
      .mockReturnValueOnce({ data: undefined, isLoading: true, isError: false })
      .mockReturnValueOnce({ data: undefined, isLoading: true, isError: false })
    expect(renderViewer()).toContain("Loading schemas…")

    useQueryMock
      .mockReturnValueOnce({ data: undefined, isLoading: false, isError: true })
      .mockReturnValueOnce({
        data: undefined,
        isLoading: false,
        isError: false,
      })
      .mockReturnValueOnce({
        data: undefined,
        isLoading: false,
        isError: false,
      })
    expect(renderViewer()).toContain("Schemas could not be loaded.")
  })

  it("renders row errors, empty tables, and synthetic rows with column types", () => {
    useQueryMock
      .mockReturnValueOnce(schemasReady)
      .mockReturnValueOnce(tablesReady)
      .mockReturnValueOnce({ data: undefined, isLoading: false, isError: true })
    expect(renderViewer()).toContain("Rows could not be loaded")

    useQueryMock
      .mockReturnValueOnce(schemasReady)
      .mockReturnValueOnce(tablesReady)
      .mockReturnValueOnce({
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
      })
    expect(renderViewer()).toContain("This table is empty")

    useQueryMock
      .mockReturnValueOnce(schemasReady)
      .mockReturnValueOnce(tablesReady)
      .mockReturnValueOnce({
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
      })
    const markup = renderViewer()
    expect(markup).toContain("synthetic-row")
    expect(markup).toContain("Page order is not stable")
    expect(markup).toContain("text")
  })
})
