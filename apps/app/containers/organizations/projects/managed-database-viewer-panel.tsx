"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Button } from "@workspace/ui/components/button"
import { managedDatabaseRowsQueryOptions, managedDatabaseSchemasQueryOptions, managedDatabaseTablesQueryOptions } from "@/lib/managed-database-query"
import { PAGE_SIZE } from "@/components/organizations/projects/managed-database-viewer-types"
import { SchemaExplorer } from "@/components/organizations/projects/managed-database-schema-explorer"
import { TableResults } from "@/components/organizations/projects/managed-database-table-results"

export function ManagedDatabaseViewer({
  projectId,
  databaseId,
  ready,
}: {
  projectId: string
  databaseId: string
  ready: boolean
}) {
  const [selectedSchema, setSelectedSchema] = useState("")
  const [selectedTable, setSelectedTable] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(0)
  const schemas = useQuery({
    ...managedDatabaseSchemasQueryOptions(projectId, databaseId),
    enabled: ready,
  })
  const schemaNames =
    schemas.data?.schemas.map(({ schemaName }) => schemaName) ?? []
  const schema = schemaNames.includes(selectedSchema)
    ? selectedSchema
    : (schemaNames[0] ?? "")
  const tables = useQuery({
    ...managedDatabaseTablesQueryOptions(projectId, databaseId, schema),
    enabled: Boolean(ready && schema),
  })
  const tableItems = tables.data?.tables ?? []
  const tableNames = tableItems.map(({ tableName }) => tableName)
  const table = tableNames.includes(selectedTable)
    ? selectedTable
    : (tableNames[0] ?? "")
  const searchTerm = search.trim().toLocaleLowerCase()
  const visibleSchemas = schemaNames.filter(
    (name) => name === schema || name.toLocaleLowerCase().includes(searchTerm)
  )
  const visibleTables = tableItems.filter(({ tableName }) =>
    tableName.toLocaleLowerCase().includes(searchTerm)
  )
  const rows = useQuery({
    ...managedDatabaseRowsQueryOptions(
      projectId,
      databaseId,
      schema,
      table,
      page,
      PAGE_SIZE
    ),
    enabled: Boolean(ready && schema && table),
  })

  function chooseSchema(name: string) {
    setSelectedSchema(name)
    setSelectedTable("")
    setPage(0)
  }

  function chooseTable(name: string) {
    setSelectedTable(name)
    setPage(0)
  }

  return (
    <section
      aria-label="Database data viewer"
      className="flex min-h-0 min-w-0 flex-1 flex-col"
    >
      <div className="grid min-h-0 min-w-0 flex-1 overflow-hidden md:grid-cols-[15rem_minmax(0,1fr)]">
        <SchemaExplorer
          schemas={schemas.data}
          schemaNames={schemaNames}
          selectedSchema={schema}
          selectedTable={table}
          tables={tables.data}
          tablesLoading={tables.isLoading}
          tablesError={tables.isError}
          visibleSchemas={visibleSchemas}
          visibleTables={visibleTables}
          search={search}
          onSearch={setSearch}
          onSelectSchema={chooseSchema}
          onSelectTable={chooseTable}
          schemasLoading={schemas.isLoading}
          schemasError={schemas.isError}
        />
        <div className="flex min-h-[20rem] min-w-0 flex-col overflow-hidden p-4 sm:p-6">
          <header className="mb-5 flex shrink-0 flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="database-data-title" className="text-xl font-semibold">
                Data explorer
              </h2>
              <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
                Read-only table browsing. Results follow PostgreSQL row-level
                security (RLS) for the viewer role. Application-level access
                rules can differ.
              </p>
            </div>
            <Button
              variant="outline"
              disabled={!table || rows.isFetching}
              onClick={() => void rows.refetch()}
            >
              {rows.isFetching ? "Refreshing…" : "Refresh rows"}
            </Button>
          </header>
          <TableResults
            schema={schema}
            table={table}
            page={page}
            rows={rows.data}
            loading={rows.isLoading}
            error={rows.isError}
            fetching={rows.isFetching}
            onPageChange={setPage}
          />
        </div>
      </div>
    </section>
  )
}
