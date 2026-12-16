"use client"

import { Badge } from "@workspace/ui/components/badge"
import type { RowsPage } from "@/components/organizations/projects/managed-database-viewer-types"
import { RowsGrid, PageControls } from "@/components/organizations/projects/managed-database-row-grid"

export function TableResults({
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
