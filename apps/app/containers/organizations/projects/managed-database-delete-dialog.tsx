"use client"

import { useRef, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { client } from "@/lib/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"

export function ManagedDatabaseDeleteDialog({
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
