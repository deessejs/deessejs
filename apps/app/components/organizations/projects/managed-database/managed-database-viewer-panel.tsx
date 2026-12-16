"use client"

import { Button } from "@workspace/ui/components/button"
import type { ManagedDatabaseViewerState } from "@/hooks/projects/use-managed-database-viewer"
import { SchemaExplorer } from "@/components/organizations/projects/managed-database-schema-explorer"
import { TableResults } from "@/components/organizations/projects/managed-database-table-results"

export function ManagedDatabaseViewer({
  view,
}: {
  view: ManagedDatabaseViewerState
}) {
  const {
    schemas,
    tables,
    rows,
    schema,
    table,
    schemaNames,
    visibleSchemas,
    visibleTables,
    search,
    setSearch,
    page,
    setPage,
    chooseSchema,
    chooseTable,
  } = view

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
