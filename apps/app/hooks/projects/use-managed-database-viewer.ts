import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  managedDatabaseRowsQueryOptions,
  managedDatabaseSchemasQueryOptions,
  managedDatabaseTablesQueryOptions,
} from "@/lib/managed-database-query"
import { PAGE_SIZE } from "@/components/organizations/projects/managed-database-viewer-types"

export function useManagedDatabaseViewer({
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

  return {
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
  }
}

export type ManagedDatabaseViewerState = ReturnType<
  typeof useManagedDatabaseViewer
>
