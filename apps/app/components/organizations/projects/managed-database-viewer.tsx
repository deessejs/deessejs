"use client"

import { useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import type { client } from "@/lib/client"
import {
  managedDatabaseRowsQueryOptions,
  managedDatabaseSchemasQueryOptions,
  managedDatabaseTablesQueryOptions,
} from "@/lib/managed-database-query"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"

type ManagedDatabasePageItem = {
  environment: string
  name: string
  status: string
  regionId: string
}

export function ManagedDatabaseViewerPage({
  projectId,
  databaseId,
  basePath,
  database,
}: {
  projectId: string
  databaseId: string
  basePath: string
  database: ManagedDatabasePageItem
}) {
  return (
    <div className="-mx-4 -my-6 flex min-h-[calc(100dvh-4rem)] min-w-0 flex-col border bg-background sm:-mx-6 md:h-[calc(100dvh-4rem)] md:min-h-[32rem] md:overflow-hidden lg:-mx-8">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <nav
            aria-label="Database location"
            className="text-xs text-muted-foreground"
          >
            <Link href={basePath} className="hover:text-foreground">
              {database.name}
            </Link>
            <span aria-hidden="true" className="px-2">
              /
            </span>
            <span aria-current="page">Data</span>
          </nav>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="text-lg font-semibold tracking-tight">
              {database.name} data
            </h1>
            <span className="text-xs text-muted-foreground">
              {database.environment} · {database.regionId} ·{" "}
              {database.status.replaceAll("_", " ")}
            </span>
          </div>
        </div>
        <nav
          aria-label="Database sections"
          className="flex shrink-0 items-center gap-1 text-sm"
        >
          <Link
            href={basePath}
            className="rounded-md px-3 py-2 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            Overview
          </Link>
          <Link
            href={`${basePath}/connection`}
            className="rounded-md px-3 py-2 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            Connection
          </Link>
          <span
            aria-current="page"
            className="rounded-md bg-accent px-3 py-2 font-medium"
          >
            Data
          </span>
        </nav>
      </header>
      <ManagedDatabaseViewer
        projectId={projectId}
        databaseId={databaseId}
        ready={database.status === "ready"}
      />
    </div>
  )
}

const PAGE_SIZE = 50

type SchemaList = Awaited<
  ReturnType<(typeof client.rpc.managedDatabases)["listSchemas"]>
>
type TableList = Awaited<
  ReturnType<(typeof client.rpc.managedDatabases)["listTables"]>
>
type TableMetadata = TableList["tables"][number]
type RowsPage = Awaited<
  ReturnType<(typeof client.rpc.managedDatabases)["selectRows"]>
>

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

function SchemaExplorer({
  schemas,
  schemaNames,
  selectedSchema,
  selectedTable,
  tables,
  tablesLoading,
  tablesError,
  visibleSchemas,
  visibleTables,
  search,
  onSearch,
  onSelectSchema,
  onSelectTable,
  schemasLoading,
  schemasError,
}: {
  schemas: SchemaList | undefined
  schemaNames: string[]
  selectedSchema: string
  selectedTable: string
  tables: TableList | undefined
  tablesLoading: boolean
  tablesError: boolean
  visibleSchemas: string[]
  visibleTables: TableMetadata[]
  search: string
  onSearch: (value: string) => void
  onSelectSchema: (name: string) => void
  onSelectTable: (name: string) => void
  schemasLoading: boolean
  schemasError: boolean
}) {
  return (
    <aside
      aria-label="Schema and table explorer"
      className="flex min-h-0 flex-col overflow-hidden border-b bg-muted/30 p-4 md:border-r md:border-b-0"
    >
      <label
        htmlFor="database-explorer-search"
        className="mb-2 block text-sm font-medium"
      >
        Filter schemas and current tables
      </label>
      <Input
        id="database-explorer-search"
        type="search"
        value={search}
        onChange={(event) => onSearch(event.target.value)}
        placeholder="Search visible names"
      />
      <div className="mt-4 max-h-48 min-h-0 flex-1 space-y-4 overflow-y-auto md:max-h-none">
        {schemasLoading ? (
          <p role="status" className="text-sm text-muted-foreground">
            Loading schemas…
          </p>
        ) : null}
        {schemasError ? (
          <p role="alert" className="text-sm text-destructive">
            Schemas could not be loaded.
          </p>
        ) : null}
        {schemaNames.length === 0 && !schemasLoading && !schemasError ? (
          <p className="text-sm text-muted-foreground">
            No accessible schemas.
          </p>
        ) : null}
        {schemas &&
          visibleSchemas.map((schemaName) => (
            <SchemaNode
              key={schemaName}
              schemaName={schemaName}
              selected={schemaName === selectedSchema}
              selectedTable={selectedTable}
              tables={tables}
              tablesLoading={tablesLoading}
              tablesError={tablesError}
              visibleTables={visibleTables}
              onSelectSchema={onSelectSchema}
              onSelectTable={onSelectTable}
            />
          ))}
      </div>
    </aside>
  )
}

function SchemaNode({
  schemaName,
  selected,
  selectedTable,
  tables,
  tablesLoading,
  tablesError,
  visibleTables,
  onSelectSchema,
  onSelectTable,
}: {
  schemaName: string
  selected: boolean
  selectedTable: string
  tables: TableList | undefined
  tablesLoading: boolean
  tablesError: boolean
  visibleTables: TableMetadata[]
  onSelectSchema: (name: string) => void
  onSelectTable: (name: string) => void
}) {
  return (
    <div>
      <Button
        variant="ghost"
        size="sm"
        aria-current={selected ? "true" : undefined}
        onClick={() => onSelectSchema(schemaName)}
        className="h-auto w-full justify-start rounded px-2 py-1 text-left font-semibold"
      >
        {schemaName}
      </Button>
      {selected ? (
        <div className="mt-1 space-y-1 pl-3">
          {tablesLoading ? (
            <p
              role="status"
              className="px-2 py-1 text-xs text-muted-foreground"
            >
              Loading tables…
            </p>
          ) : null}
          {tablesError ? (
            <p role="alert" className="px-2 py-1 text-xs text-destructive">
              Tables could not be loaded.
            </p>
          ) : null}
          {!tablesLoading && !tablesError && visibleTables.length === 0 ? (
            <p className="px-2 py-1 text-xs text-muted-foreground">
              {tables?.tables.length
                ? "No matching tables."
                : "No tables in this schema."}
            </p>
          ) : null}
          {visibleTables.map(({ tableName, tableType }) => (
            <Button
              key={tableName}
              variant="ghost"
              size="sm"
              aria-current={tableName === selectedTable ? "true" : undefined}
              onClick={() => onSelectTable(tableName)}
              className={cn(
                "h-auto w-full justify-between rounded px-2 py-1.5 text-left",
                tableName === selectedTable && "bg-accent font-medium"
              )}
            >
              <span className="truncate">{tableName}</span>
              <span className="shrink-0 text-[10px] text-muted-foreground">
                {tableType === "VIEW" ? "VIEW" : "TABLE"}
              </span>
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function TableResults({
  schema,
  table,
  page,
  rows,
  loading,
  error,
  fetching,
  onPageChange,
}: {
  schema: string
  table: string
  page: number
  rows: RowsPage | undefined
  loading: boolean
  error: boolean
  fetching: boolean
  onPageChange: (update: (page: number) => number) => void
}) {
  if (!table) {
    return (
      <div className="flex min-h-56 items-center justify-center text-center text-sm text-muted-foreground">
        Select a table to browse its rows.
      </div>
    )
  }

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">{schema}</p>
            <h3 className="truncate text-lg font-semibold">{table}</h3>
          </div>
          {rows ? (
            <Badge variant="outline">
              Page {page + 1} · {rows.rows.length} rows
            </Badge>
          ) : null}
        </div>
        {loading ? (
          <p
            role="status"
            className="shrink-0 py-12 text-center text-sm text-muted-foreground"
          >
            Loading table rows…
          </p>
        ) : null}
        {error ? <RowsError /> : null}
        {rows && !rows.stableOrdering ? <UnstableOrderNotice /> : null}
        {rows?.rows.length === 0 ? <EmptyRows /> : null}
        {rows && rows.rows.length > 0 ? (
          <RowsGrid schema={schema} table={table} page={page} rows={rows} />
        ) : null}
        {rows ? (
          <PageControls
            page={page}
            rows={rows}
            fetching={fetching}
            onPageChange={onPageChange}
          />
        ) : null}
      </div>
    </>
  )
}

function RowsError() {
  return (
    <div
      role="alert"
      className="rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm"
    >
      <p className="font-medium text-destructive">Rows could not be loaded</p>
      <p className="mt-1 text-muted-foreground">
        Check that the viewer role can read this table, then refresh to try
        again.
      </p>
    </div>
  )
}

function UnstableOrderNotice() {
  return (
    <div className="mb-3 rounded-md border p-4 text-sm">
      <p className="font-medium">Page order is not stable</p>
      <p className="mt-1 text-muted-foreground">
        This table has no primary key. PostgreSQL does not guarantee row order,
        so rows may move between pages or refreshes.
      </p>
    </div>
  )
}

function EmptyRows() {
  return (
    <div className="rounded-md border border-dashed py-12 text-center">
      <p className="font-medium">This table is empty</p>
      <p className="mt-1 text-sm text-muted-foreground">
        There are no visible rows on this page.
      </p>
    </div>
  )
}

function RowsGrid({
  schema,
  table,
  page,
  rows,
}: {
  schema: string
  table: string
  page: number
  rows: RowsPage
}) {
  return (
    <div className="min-h-0 flex-1 overflow-auto rounded-md border">
      <table className="w-full min-w-max text-left text-sm">
        <caption className="sr-only">
          Rows from {schema}.{table}, page {page + 1}
        </caption>
        <thead className="sticky top-0 bg-muted">
          <tr className="border-b">
            {rows.columns.map(({ name, type }) => (
              <th key={name} scope="col" className="px-3 py-2 align-top">
                <span className="block font-medium">{name}</span>
                <span className="block font-mono text-[10px] font-normal text-muted-foreground">
                  {type}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.rows.map((row, rowIndex) => {
            const values = asRecord(row)
            return (
              <tr
                key={`${page}-${rowIndex}`}
                className="border-b last:border-0 even:bg-muted/20"
              >
                {rows.columns.map(({ name }) => (
                  <td
                    key={name}
                    className="max-w-xs px-3 py-2 align-top font-mono text-xs"
                  >
                    <span
                      className="block max-h-20 max-w-xs overflow-auto break-words whitespace-pre-wrap"
                      title={formatCell(values[name])}
                    >
                      {formatCell(values[name])}
                    </span>
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function PageControls({
  page,
  rows,
  fetching,
  onPageChange,
}: {
  page: number
  rows: RowsPage
  fetching: boolean
  onPageChange: (update: (page: number) => number) => void
}) {
  return (
    <nav
      aria-label="Table result pages"
      className="mt-4 flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-xs text-muted-foreground">
        Showing up to {PAGE_SIZE} rows per page
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page === 0 || fetching}
          onClick={() => onPageChange((value) => Math.max(0, value - 1))}
        >
          Previous
        </Button>
        <span aria-live="polite" className="min-w-16 text-center text-sm">
          {page + 1}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={!rows.hasMore || fetching}
          onClick={() => onPageChange((value) => value + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  )
}

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return "NULL"
  if (typeof value === "string") return value
  if (typeof value === "object") return JSON.stringify(value)
  return String(value)
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}
