import { queryOptions } from "@tanstack/react-query"
import { client } from "@/lib/client"

export const managedDatabaseListQueryOptions = (projectId: string) =>
  queryOptions({
    queryKey: ["managed-databases", projectId] as const,
    queryFn: () => client.rpc.managedDatabases.list({ projectId }),
    refetchInterval: (query) =>
      query.state.data?.databases.some(
        (database) =>
          database.status === "provisioning" || database.status === "deleting"
      )
        ? 2_000
        : false,
  })

export const managedDatabaseQueryOptions = (
  projectId: string,
  databaseId: string
) =>
  queryOptions({
    queryKey: ["managed-database", projectId, databaseId] as const,
    queryFn: () => client.rpc.managedDatabases.get({ projectId, databaseId }),
    refetchInterval: (query) =>
      query.state.data?.database.status === "provisioning" ||
      query.state.data?.database.status === "deleting"
        ? 2_000
        : false,
  })

export const managedDatabaseSchemasQueryOptions = (
  projectId: string,
  databaseId: string
) =>
  queryOptions({
    queryKey: ["managed-schemas", projectId, databaseId] as const,
    queryFn: () =>
      client.rpc.managedDatabases.listSchemas({ projectId, databaseId }),
  })

export const managedDatabaseTablesQueryOptions = (
  projectId: string,
  databaseId: string,
  schema: string
) =>
  queryOptions({
    queryKey: ["managed-tables", projectId, databaseId, schema] as const,
    queryFn: () =>
      client.rpc.managedDatabases.listTables({ projectId, databaseId, schema }),
  })

export const managedDatabaseRowsQueryOptions = (
  projectId: string,
  databaseId: string,
  schema: string,
  table: string,
  page = 0,
  pageSize: 25 | 50 | 100 = 50
) =>
  queryOptions({
    queryKey: [
      "managed-rows",
      projectId,
      databaseId,
      schema,
      table,
      page,
      pageSize,
    ] as const,
    queryFn: () =>
      client.rpc.managedDatabases.selectRows({
        projectId,
        databaseId,
        schema,
        table,
        page,
        pageSize,
      }),
  })
