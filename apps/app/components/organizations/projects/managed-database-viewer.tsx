"use client"

import { ManagedDatabaseViewer } from "./managed-database-viewer-panel.js"
export { ManagedDatabaseViewer } from "./managed-database-viewer-panel.js"
import type { ManagedDatabasePageItem } from "./managed-database-viewer-types.js"
export type { ManagedDatabasePageItem } from "./managed-database-viewer-types.js"

import Link from "next/link"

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
