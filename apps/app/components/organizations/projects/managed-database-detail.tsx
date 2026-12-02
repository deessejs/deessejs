"use client"

import { useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { client } from "@/lib/client"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

export function ManagedDatabaseDetail({
  projectId,
  databaseId,
  basePath,
  section = "overview",
}: {
  projectId: string
  databaseId: string
  basePath: string
  section?: "overview" | "connection" | "data"
}) {
  const [uri, setUri] = useState<string | null>(null)
  const [revealing, setRevealing] = useState(false)
  const [revealError, setRevealError] = useState(false)
  const [schema, setSchema] = useState("")
  const [table, setTable] = useState("")
  const database = useQuery({
    queryKey: ["managed-database", projectId, databaseId],
    queryFn: () => client.rpc.managedDatabases.get({ projectId, databaseId }),
  })
  const schemas = useQuery({
    queryKey: ["managed-schemas", databaseId],
    queryFn: () =>
      client.rpc.managedDatabases.listSchemas({ projectId, databaseId }),
    enabled: database.data?.database.status === "ready",
  })
  const tables = useQuery({
    queryKey: ["managed-tables", databaseId, schema],
    queryFn: () =>
      client.rpc.managedDatabases.listTables({ projectId, databaseId, schema }),
    enabled: Boolean(schema),
  })
  const rows = useQuery({
    queryKey: ["managed-rows", databaseId, schema, table],
    queryFn: () =>
      client.rpc.managedDatabases.selectRows({
        projectId,
        databaseId,
        schema,
        table,
      }),
    enabled: Boolean(schema && table),
  })
  async function revealConnection() {
    setRevealing(true)
    setRevealError(false)
    try {
      const result = await client.rpc.managedDatabases.revealConnection({
        projectId,
        databaseId,
      })
      setUri(result.uri)
    } catch {
      setRevealError(true)
    } finally {
      setRevealing(false)
    }
  }

  if (database.isLoading) return <p role="status">Loading database…</p>
  if (database.isError || !database.data)
    return (
      <p role="alert" className="text-destructive">
        Database could not be loaded.
      </p>
    )
  const item = database.data.database

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header>
        <p className="text-sm text-muted-foreground">
          {item.environment} database
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">{item.name}</h1>
        <div className="mt-2 flex items-center gap-2">
          <Badge variant={item.status === "ready" ? "secondary" : "outline"}>
            {item.status.replaceAll("_", " ")}
          </Badge>
          <span className="text-sm text-muted-foreground">{item.regionId}</span>
        </div>
      </header>
      <nav aria-label="Database pages" className="flex gap-2">
        <Link
          href={`${basePath}/data`}
          className="rounded-md px-3 py-2 text-sm underline"
        >
          Data
        </Link>
        <Link
          href={`${basePath}/connection`}
          className="rounded-md px-3 py-2 text-sm underline"
        >
          Connection
        </Link>
      </nav>
      {section === "overview" || section === "connection" ? (
        <Card>
          <CardHeader>
            <CardTitle>Connection</CardTitle>
            <CardDescription>
              Set this value as DATABASE_URL in your project’s local environment
              or deployment settings. Then run the migration command already
              defined by your project.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {uri ? (
              <>
                <div
                  className="rounded-md border bg-muted p-3 font-mono text-xs break-all"
                  aria-label="Database connection URI"
                >
                  {uri}
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => void navigator.clipboard.writeText(uri)}
                  >
                    Copy DATABASE_URL
                  </Button>
                  <Button variant="outline" onClick={() => setUri(null)}>
                    Hide
                  </Button>
                </div>
              </>
            ) : (
              <Button
                onClick={() => void revealConnection()}
                disabled={revealing || item.status !== "ready"}
              >
                {revealing ? "Loading connection…" : "Reveal connection string"}
              </Button>
            )}
            {revealError ? (
              <p role="alert" className="text-sm text-destructive">
                The connection string could not be revealed.
              </p>
            ) : null}
            <p className="text-xs text-muted-foreground">
              Revealing the URI is audited. It is held only in this page’s
              temporary memory and is cleared when hidden or when you leave.
            </p>
          </CardContent>
        </Card>
      ) : null}
      {section === "overview" || section === "data" ? (
        <Card>
          <CardHeader>
            <CardTitle>Data</CardTitle>
            <CardDescription>
              Browse schemas and the first 100 rows in a table. Schema changes
              stay in your project’s migrations.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {!schema ? (
              <div className="flex flex-wrap gap-2">
                {schemas.data?.schemas.map((entry) => (
                  <Button
                    key={entry.schemaName}
                    variant="outline"
                    onClick={() => setSchema(entry.schemaName)}
                  >
                    {entry.schemaName}
                  </Button>
                ))}
                {schemas.isLoading ? (
                  <p role="status">Loading schemas…</p>
                ) : null}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm">Schema: {schema}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSchema("")
                      setTable("")
                    }}
                  >
                    Change
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {tables.data?.tables.map((entry) => (
                    <Button
                      key={entry.tableName}
                      variant={
                        entry.tableName === table ? "default" : "outline"
                      }
                      onClick={() => setTable(entry.tableName)}
                    >
                      {entry.tableName}
                    </Button>
                  ))}
                  {tables.isLoading ? (
                    <p role="status">Loading tables…</p>
                  ) : null}
                </div>
                {rows.isError ? (
                  <p role="alert" className="text-destructive">
                    Rows could not be read.
                  </p>
                ) : null}
                {rows.data ? (
                  <div className="overflow-x-auto rounded-md border">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b bg-muted">
                          {rows.data.columns.map((column) => (
                            <th key={column} className="px-3 py-2 font-medium">
                              {column}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.data.rows.map((row, index) => (
                          <tr key={index} className="border-b last:border-0">
                            {rows.data!.columns.map((column) => (
                              <td
                                key={column}
                                className="max-w-xs truncate px-3 py-2 font-mono text-xs"
                              >
                                {String(
                                  (row as Record<string, unknown>)[column] ??
                                    "NULL"
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {rows.data.rows.length === 0 ? (
                      <p className="p-4 text-sm text-muted-foreground">
                        No rows yet. Insert one through your project to verify
                        the connection.
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </>
            )}
            {schemas.isError || tables.isError ? (
              <p role="alert" className="text-sm text-destructive">
                Database metadata could not be loaded.
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
