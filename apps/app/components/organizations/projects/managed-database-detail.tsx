"use client"

import Link from "next/link"
import { useRef, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "@/lib/client"
import {
  managedDatabaseListQueryOptions,
  managedDatabaseQueryOptions,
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
import { ManagedDatabaseViewer } from "./managed-database-viewer"

const recoveryDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
})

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
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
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
            <span className="text-sm text-muted-foreground">
              {item.regionId}
            </span>
          </div>
        </div>
        {item.canDelete &&
        item.status !== "deleted_recoverable" &&
        item.status !== "deleted" ? (
          <ManagedDatabaseDeleteDialog
            projectId={projectId}
            databaseId={databaseId}
            name={item.name}
            environment={item.environment}
            status={item.status}
            databaseQueryKey={databaseOptions.queryKey}
            databaseListQueryKey={listOptions.queryKey}
          />
        ) : null}
      </header>
      <DeletionStatusNotice
        status={item.status}
        recoveryExpiresAt={item.recoveryExpiresAt}
      />
      {item.status === "ready" ? (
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
      {item.status === "ready" &&
      (section === "overview" || section === "connection") ? (
        <ConnectionSection
          projectId={projectId}
          databaseId={databaseId}
          ready={item.status === "ready"}
        />
      ) : null}
      {item.status === "ready" &&
      (section === "overview" || section === "data") ? (
        <DataSection
          projectId={projectId}
          databaseId={databaseId}
          ready={item.status === "ready"}
        />
      ) : null}
    </div>
  )
}

function DeletionStatusNotice({
  status,
  recoveryExpiresAt,
}: {
  status: string
  recoveryExpiresAt?: string | null
}) {
  if (status === "deleted_recoverable") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Neon project deleted</CardTitle>
          <CardDescription>
            Its database contents are unavailable. Contact support promptly if
            you need recovery. Neon&apos;s recovery window ends{" "}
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

  return null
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
  return <ManagedDatabaseViewer projectId={projectId} databaseId={databaseId} ready={ready} />
}
