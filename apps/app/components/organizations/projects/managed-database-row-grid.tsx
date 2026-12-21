import { Button } from "@workspace/ui/components/button"
import type { RowsPage } from "@/components/organizations/projects/managed-database-viewer-types"
import { PAGE_SIZE } from "@/components/organizations/projects/managed-database-viewer-types"

export function RowsGrid({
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

export function PageControls({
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
