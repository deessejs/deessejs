"use client"

import { useRef, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { client } from "@/lib/client"
import { Button } from "@workspace/ui/components/button"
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

export function ManagedDatabaseRestoreDialog({
  projectId,
  databaseId,
  name,
  environment,
  checkStatus,
  databaseQueryKey,
  databaseListQueryKey,
}: {
  projectId: string
  databaseId: string
  name: string
  environment: string
  checkStatus: boolean
  databaseQueryKey: readonly unknown[]
  databaseListQueryKey: readonly unknown[]
}) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [confirmation, setConfirmation] = useState("")
  const idempotencyKey = useRef("")
  const [restoring, setRestoring] = useState(false)
  const [failed, setFailed] = useState(false)

  async function restore() {
    if (confirmation !== name) return
    setRestoring(true)
    setFailed(false)
    const requestKey = idempotencyKey.current || crypto.randomUUID()
    idempotencyKey.current = requestKey
    try {
      await client.rpc.managedDatabases.restore({
        projectId,
        databaseId,
        idempotencyKey: requestKey,
      })
      idempotencyKey.current = ""
      setConfirmation("")
      setOpen(false)
    } catch {
      setFailed(true)
    } finally {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: databaseQueryKey }),
        queryClient.invalidateQueries({ queryKey: databaseListQueryKey }),
      ])
      setRestoring(false)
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
        <Button size="sm">
          {checkStatus ? "Check restore status" : "Restore database"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {checkStatus ? `Check restore status for ${name}?` : `Restore ${name}?`}
          </DialogTitle>
          <DialogDescription>
            {checkStatus ? (
              "This checks the existing mapped Neon project and its saved connections. If its recovery request is still in progress, DS will not submit another request."
            ) : (
              <>
                This restores the existing Neon project for the {environment}
                database in this DS project, including its recoverable branches
                and settings. The existing database resource stays the same.
                Database access returns after DS verifies both saved runtime and
                migration connections. Some Neon integrations need
                reconfiguration after recovery, including Data API, GitHub,
                monitoring, scoped credentials, and Neon-managed Vercel
                connections. Vercel-managed Neon projects are re-imported only
                while the organization integration still exists.
              </>
            )}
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
            Restore could not be verified. If this check was attempted before
            five minutes elapsed, refresh and wait for the lease to expire. If
            recovery remains uncertain, inspect the mapped project in Neon. If
            it is active, refresh this page so DS can verify its saved
            connections. Contact support if it is missing, expired, or unclear.
          </p>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            disabled={confirmation !== name || restoring}
            onClick={() => void restore()}
          >
            {restoring
              ? checkStatus
                ? "Checking…"
                : "Restoring…"
              : checkStatus
                ? "Check existing project"
                : "Restore existing Neon project"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
