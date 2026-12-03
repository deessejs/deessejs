"use client"

import Link from "next/link"
import { useRef, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "@/lib/client"
import {
  managedDatabaseListQueryOptions,
  managedDatabaseQueryOptions,
  managedDatabaseRowsQueryOptions,
  managedDatabaseSchemasQueryOptions,
  managedDatabaseTablesQueryOptions,
} from "@/lib/managed-database-query"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { ManagedDatabaseRestoreDialog } from "./managed-database-restore-dialog"

const recoveryDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
})

type ManagedDatabaseDetailItem = {
  environment: string
  name: string
  status: string
  regionId: string
  canDelete: boolean
  latestOperationType?: string | null
  latestOperationErrorCode?: string | null
  recoveryExpiresAt?: string | null
}
type ManagedDatabaseSection = "overview" | "connection" | "data"

export function ManagedDatabaseDetail({
  projectId,
  databaseId,
  basePath,
  section = "overview",
}: {
  projectId: string
  databaseId: string
  basePath: string
  section?: ManagedDatabaseSection
}) {
  const databaseOptions = managedDatabaseQueryOptions(projectId, databaseId)
  const listOptions = managedDatabaseListQueryOptions(projectId)
  const database = useQuery(databaseOptions)

  if (database.isLoading) return <p role="status">Loading database…</p>
  if (database.isError || !database.data) {
    return (
      <p role="alert" className="text-destructive">
        Database could not be loaded.
      </p>
    )
  }

  const item = database.data.database
  return (
    <ManagedDatabaseDetailContent
      item={item}
      projectId={projectId}
      databaseId={databaseId}
      basePath={basePath}
      section={section}
      databaseQueryKey={databaseOptions.queryKey}
      databaseListQueryKey={listOptions.queryKey}
    />
  )
}

function ManagedDatabaseDetailContent({
  item,
  projectId,
  databaseId,
  basePath,
  section,
  databaseQueryKey,
  databaseListQueryKey,
}: {
  item: ManagedDatabaseDetailItem
  projectId: string
  databaseId: string
  basePath: string
  section: ManagedDatabaseSection
  databaseQueryKey: readonly unknown[]
  databaseListQueryKey: readonly unknown[]
}) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <ManagedDatabaseHeader
        item={item}
        projectId={projectId}
        databaseId={databaseId}
        databaseQueryKey={databaseQueryKey}
        databaseListQueryKey={databaseListQueryKey}
      />
      <DeletionStatusNotice
        status={item.status}
        operationType={item.latestOperationType}
        operationErrorCode={item.latestOperationErrorCode}
        recoveryExpiresAt={item.recoveryExpiresAt}
      />
      <ManagedDatabaseSections
        projectId={projectId}
        databaseId={databaseId}
        basePath={basePath}
        section={section}
        ready={item.status === "ready"}
      />
    </div>
  )
}

function ManagedDatabaseHeader({
  item,
  projectId,
  databaseId,
  databaseQueryKey,
  databaseListQueryKey,
}: {
  item: ManagedDatabaseDetailItem
  projectId: string
  databaseId: string
  databaseQueryKey: readonly unknown[]
  databaseListQueryKey: readonly unknown[]
}) {
  const restoreInProgress =
    item.latestOperationType === "restore" && item.status === "provisioning"
  const restoreNeedsReconciliation =
    item.latestOperationType === "restore" &&
    item.status === "needs_reconciliation"
  const canShowDelete =
    item.canDelete &&
    !["deleted_recoverable", "deleted"].includes(item.status) &&
    !restoreInProgress &&
    !restoreNeedsReconciliation
  const canShowRestore =
    item.canDelete &&
    (item.status === "deleted_recoverable" ||
      restoreNeedsReconciliation ||
      restoreInProgress)

  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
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
      </div>
      {canShowDelete ? (
        <ManagedDatabaseDeleteDialog
          projectId={projectId}
          databaseId={databaseId}
          name={item.name}
          environment={item.environment}
          status={item.status}
          databaseQueryKey={databaseQueryKey}
          databaseListQueryKey={databaseListQueryKey}
        />
      ) : null}
      {canShowRestore ? (
        <ManagedDatabaseRestoreDialog
          projectId={projectId}
          databaseId={databaseId}
          name={item.name}
          environment={item.environment}
          checkStatus={restoreInProgress}
          databaseQueryKey={databaseQueryKey}
          databaseListQueryKey={databaseListQueryKey}
        />
      ) : null}
    </header>
  )
}

function ManagedDatabaseSections({
  projectId,
  databaseId,
  basePath,
  section,
  ready,
}: {
  projectId: string
  databaseId: string
  basePath: string
  section: ManagedDatabaseSection
  ready: boolean
}) {
  return (
    <>
      {ready ? (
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
      ) : null}
      {ready && (section === "overview" || section === "connection") ? (
        <ConnectionSection projectId={projectId} databaseId={databaseId} ready />
      ) : null}
      {ready && (section === "overview" || section === "data") ? (
        <DataSection projectId={projectId} databaseId={databaseId} ready />
      ) : null}
    </>
  )
}

function DeletionStatusNotice({
  status,
  operationType,
  operationErrorCode,
  recoveryExpiresAt,
}: {
  status: string
  operationType: string | null | undefined
  operationErrorCode: string | null | undefined
  recoveryExpiresAt: string | null | undefined
}) {
  if (status === "deleted_recoverable") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Neon project deleted</CardTitle>
          <CardDescription>
            Its database contents are unavailable. You can restore the existing
            Neon project before the recovery window ends{" "}
            {recoveryExpiresAt
              ? recoveryDateFormatter.format(new Date(recoveryExpiresAt))
              : "the provider recovery window expires"}
            .
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  if (status === "deleting") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Neon project deletion is being reconciled</CardTitle>
          <CardDescription>
            Database access is disabled while DS checks the linked Neon project
            deletion status.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  if (status === "needs_reconciliation") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Database recovery needs verification</CardTitle>
          <CardDescription>
            <RestoreReconciliationDescription
              operationErrorCode={operationErrorCode}
            />
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  if (status === "provisioning" && operationType === "restore") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Database restore is being verified</CardTitle>
          <CardDescription>
            Database access stays disabled until DS confirms the saved runtime
            and migration connections work. If this remains in progress for
            more than five minutes, use Check restore status to reconcile the
            existing project.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  if (status === "deleted") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Neon recovery period expired</CardTitle>
          <CardDescription>
            This mapped Neon project can no longer be recovered. The DS
            database record is retained, and no replacement project was created.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return null
}

function RestoreReconciliationDescription({
  operationErrorCode,
}: {
  operationErrorCode: string | null | undefined
}) {
  if (operationErrorCode === "recovery_expired_uncertain") {
    return (
      <>
        The recovery window expired while the restore outcome was uncertain.
        DS checked the mapped Neon project, but it is not confirmed active.
        Contact support to reconcile this existing project.
      </>
    )
  }
  if (
    operationErrorCode === "manual_reconciliation" ||
    operationErrorCode === "restore_post_uncertain"
  ) {
    return (
      <>
        Neon could not confirm the project&apos;s recovery state. Check the
        mapped project in Neon. If it is active, refresh this page so DS can
        verify its saved connections. If it is still listed as deleted and
        recoverable, retry here. Contact support if it is missing, expired, or
        its state is unclear.
      </>
    )
  }
  return (
    <>
      Database access stays disabled while DS checks the existing Neon project
      and its saved connections.
    </>
  )
}

function ManagedDatabaseDeleteDialog({
  projectId,
  databaseId,
  name,
  environment,
  status,
  databaseQueryKey,
  databaseListQueryKey,
}: {
  projectId: string
  databaseId: string
  name: string
  environment: string
  status: string
  databaseQueryKey: readonly unknown[]
  databaseListQueryKey: readonly unknown[]
}) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [confirmation, setConfirmation] = useState("")
  const idempotencyKey = useRef("")
  const [deleting, setDeleting] = useState(false)
  const [failed, setFailed] = useState(false)

  async function deleteDatabase() {
    if (confirmation !== name) return
    const requestKey = idempotencyKey.current || crypto.randomUUID()
    idempotencyKey.current = requestKey
    setDeleting(true)
    setFailed(false)
    try {
      await client.rpc.managedDatabases.delete({
        projectId,
        databaseId,
        idempotencyKey: requestKey,
      })
      idempotencyKey.current = ""
      setOpen(false)
      setConfirmation("")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: databaseQueryKey }),
        queryClient.invalidateQueries({ queryKey: databaseListQueryKey }),
      ])
    } catch {
      setFailed(true)
      await queryClient.invalidateQueries({ queryKey: databaseQueryKey })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) setConfirmation("")
      }}
    >
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm">
          {status === "deleting" || status === "needs_reconciliation"
            ? "Retry deletion"
            : "Delete database"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {name}?</DialogTitle>
          <DialogDescription>
            This deletes the Neon project for the {environment} database,
            including all its branches, databases, endpoints, roles, and
            database contents. Neon may allow recovery for up to seven days. The
            DS project remains.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <p className="text-sm text-muted-foreground">
            Type <strong>{name}</strong> to confirm.
          </p>
          <Input
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
          />
        </div>
        {failed ? (
          <p role="alert" className="text-sm text-destructive">
            Deletion could not be confirmed. Retry to check the Neon project
            status.
          </p>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={confirmation !== name || deleting}
            onClick={() => void deleteDatabase()}
          >
            {deleting ? "Deleting…" : "Delete Neon project"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ConnectionSection({
  projectId,
  databaseId,
  ready,
}: {
  projectId: string
  databaseId: string
  ready: boolean
}) {
  const [connections, setConnections] = useState<{ runtime: string; migration: string } | null>(null)
  const [revealing, setRevealing] = useState(false)
  const [revealError, setRevealError] = useState(false)

  async function revealConnection() {
    setRevealing(true)
    setRevealError(false)
    try {
      const result = await client.rpc.managedDatabases.revealConnection({
        projectId,
        databaseId,
      })
      setConnections({ runtime: result.runtime.uri, migration: result.migration?.uri ?? "" })
    } catch {
      setRevealError(true)
    } finally {
      setRevealing(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Connection</CardTitle>
        <CardDescription>
          Use DATABASE_URL for runtime connections and DATABASE_URL_UNPOOLED for migrations.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        {connections ? (
          <>
            {([ ["DATABASE_URL", connections.runtime], ["DATABASE_URL_UNPOOLED", connections.migration] ] as const).map(([name, value]) => (
              <div key={name} className="grid gap-2">
                <strong>{name}</strong>
                {value ? <><div className="rounded-md border bg-muted p-3 font-mono text-xs break-all" aria-label={`${name} connection URI`}>{value}</div><Button onClick={() => void navigator.clipboard.writeText(value)}>Copy {name}</Button></> : <p>Direct migration connection is unavailable. Reveal again after the database finishes provisioning.</p>}
              </div>
            ))}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setConnections(null)}>
                Hide
              </Button>
            </div>
          </>
        ) : (
          <Button
            onClick={() => void revealConnection()}
            disabled={revealing || !ready}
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
          Revealing the URI is audited. It is held only in this page’s temporary
          memory and is cleared when hidden or when you leave.
        </p>
      </CardContent>
    </Card>
  )
}

function DataSection({
  projectId,
  databaseId,
  ready,
}: {
  projectId: string
  databaseId: string
  ready: boolean
}) {
  const [schema, setSchema] = useState("")
  const [table, setTable] = useState("")
  const schemas = useQuery({
    ...managedDatabaseSchemasQueryOptions(projectId, databaseId),
    enabled: ready,
  })
  const tables = useQuery({
    ...managedDatabaseTablesQueryOptions(projectId, databaseId, schema),
    enabled: Boolean(schema),
  })
  const rows = useQuery({
    ...managedDatabaseRowsQueryOptions(projectId, databaseId, schema, table),
    enabled: Boolean(schema && table),
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Data</CardTitle>
        <CardDescription>
          Browse schemas and the first 100 rows in a table. Reads use a
          read-only database role and respect PostgreSQL row-level security;
          application-level authorization can behave differently. Schema changes
          stay in your project’s migrations.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {!schema ? (
          <SchemaChoices
            schemas={schemas.data?.schemas.map((item) => item.schemaName) ?? []}
            loading={schemas.isLoading}
            onSelect={setSchema}
          />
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
            <TableChoices
              tables={tables.data?.tables.map((item) => item.tableName) ?? []}
              selected={table}
              loading={tables.isLoading}
              onSelect={setTable}
            />
            {rows.isError ? (
              <p role="alert" className="text-destructive">
                Rows could not be read.
              </p>
            ) : null}
            {rows.data ? <RowsTable result={rows.data} /> : null}
          </>
        )}
        {schemas.isError || tables.isError ? (
          <p role="alert" className="text-sm text-destructive">
            Database metadata could not be loaded.
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}

function SchemaChoices({
  schemas,
  loading,
  onSelect,
}: {
  schemas: string[]
  loading: boolean
  onSelect: (schema: string) => void
}) {
  if (loading) return <p role="status">Loading schemas…</p>
  return (
    <div className="flex flex-wrap gap-2">
      {schemas.map((name) => (
        <Button key={name} variant="outline" onClick={() => onSelect(name)}>
          {name}
        </Button>
      ))}
      {!schemas.length ? (
        <p className="text-sm text-muted-foreground">No schemas available.</p>
      ) : null}
    </div>
  )
}

function TableChoices({
  tables,
  selected,
  loading,
  onSelect,
}: {
  tables: string[]
  selected: string
  loading: boolean
  onSelect: (table: string) => void
}) {
  if (loading) return <p role="status">Loading tables…</p>
  return (
    <div className="flex flex-wrap gap-2">
      {tables.map((name) => (
        <Button
          key={name}
          variant={name === selected ? "default" : "outline"}
          onClick={() => onSelect(name)}
        >
          {name}
        </Button>
      ))}
      {!tables.length ? (
        <p className="text-sm text-muted-foreground">
          No tables in this schema.
        </p>
      ) : null}
    </div>
  )
}

function RowsTable({
  result,
}: {
  result: Awaited<
    ReturnType<(typeof client.rpc.managedDatabases)["selectRows"]>
  >
}) {
  const { columns, rows } = result
  if (!rows.length) {
    return (
      <p className="text-sm text-muted-foreground">
        No rows yet. Insert one through your project to verify the connection.
      </p>
    )
  }

  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b bg-muted">
            {columns.map((column) => (
              <th key={column} className="px-3 py-2 font-medium">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr
              key={`${rowIndex}-${JSON.stringify(row)}`}
              className="border-b last:border-0"
            >
              {columns.map((column) => (
                <td
                  key={column}
                  className="max-w-xs truncate px-3 py-2 font-mono text-xs"
                >
                  {String((row as Record<string, unknown>)[column] ?? "NULL")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
