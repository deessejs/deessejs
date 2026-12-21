import type { client } from "@/lib/client"

export type ManagedDatabasePageItem = {
  environment: string
  name: string
  status: string
  regionId: string
}

export const PAGE_SIZE = 50

export type SchemaList = Awaited<
  ReturnType<(typeof client.rpc.managedDatabases)["listSchemas"]>
>
export type TableList = Awaited<
  ReturnType<(typeof client.rpc.managedDatabases)["listTables"]>
>
export type TableMetadata = TableList["tables"][number]
export type RowsPage = Awaited<
  ReturnType<(typeof client.rpc.managedDatabases)["selectRows"]>
>
