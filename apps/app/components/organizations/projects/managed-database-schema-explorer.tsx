"use client"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"
import type { SchemaList, TableList, TableMetadata } from "@/components/organizations/projects/managed-database-viewer-types"

export function SchemaExplorer({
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
