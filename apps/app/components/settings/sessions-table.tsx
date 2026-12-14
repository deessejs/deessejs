"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@workspace/ui/components/button"
import { RowsSkeleton } from "@/components/loading/page-skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import { SessionsList, type AccountSession } from "./sessions-list"

function RevokeOtherSessionsDialog({
  open,
  pending,
  disabled,
  onOpenChange,
  onConfirm,
}: {
  open: boolean
  pending: boolean
  disabled: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}) {
  return (
    <div className="flex justify-end">
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" disabled={disabled}>
            Sign out everywhere else
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sign out of other sessions?</DialogTitle>
            <DialogDescription>
              You will be signed out of all other devices and browsers. Only
              your current session will remain active.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={onConfirm}
              disabled={pending}
            >
              {pending ? "Signing out…" : "Sign out everywhere"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function SessionsStatus({
  loading,
  error,
  hasSessions,
  canRetry,
  onRetry,
}: {
  loading: boolean
  error: string | undefined
  hasSessions: boolean
  canRetry: boolean
  onRetry: () => void
}) {
  if (loading && !hasSessions) {
    return <RowsSkeleton label="Loading sessions" count={3} />
  }

  if (error) {
    return (
      <div role="alert" className="flex items-center justify-between gap-3">
        <p className="text-sm text-destructive">{error}</p>
        {canRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        )}
      </div>
    )
  }

  if (!loading && !hasSessions) {
    return (
      <p className="text-sm text-muted-foreground">No other active sessions.</p>
    )
  }

  return null
}

export function SessionsTable({
  sessionPending,
  hasSessionUser,
  userIdKnown,
  sessions,
  sessionsPending,
  sessionsError,
  sessionsFailed,
  onRetry,
  revokePending,
  revokingToken,
  revokeOtherPending,
  onRevokeSession,
  onRevokeOthers,
}: {
  sessionPending: boolean
  hasSessionUser: boolean
  userIdKnown: boolean
  sessions: AccountSession[]
  sessionsPending: boolean
  sessionsError: string | undefined
  sessionsFailed: boolean
  onRetry: () => void
  revokePending: boolean
  revokingToken: AccountSession["token"] | undefined
  revokeOtherPending: boolean
  onRevokeSession: (
    token: AccountSession["token"],
    callbacks: { onError: (error: Error) => void }
  ) => void
  onRevokeOthers: (callbacks: {
    onSuccess: () => void
    onError: (error: Error) => void
  }) => void
}) {
  const loading = sessionPending || (userIdKnown && sessionsPending)
  const loadError =
    !sessionPending && !hasSessionUser
      ? "Your session is unavailable. Sign in again to view active sessions."
      : sessionsError
  const [revokeAllOpen, setRevokeAllOpen] = useState(false)

  function revokeSessionToken(token: AccountSession["token"]) {
    onRevokeSession(token, {
      onError: (error) => toast.error(error.message),
    })
  }

  function revokeOtherActiveSessions() {
    onRevokeOthers({
      onSuccess: () => setRevokeAllOpen(false),
      onError: (error) => toast.error(error.message),
    })
  }

  const actionsDisabled = loading || loadError !== undefined || revokeOtherPending

  return (
    <div className="flex flex-col gap-4">
      <RevokeOtherSessionsDialog
        open={revokeAllOpen}
        pending={revokeOtherPending}
        disabled={actionsDisabled}
        onOpenChange={setRevokeAllOpen}
        onConfirm={revokeOtherActiveSessions}
      />
      <div className="flex flex-col gap-2">
        <SessionsStatus
          loading={loading}
          error={loadError}
          hasSessions={sessions.length > 0}
          canRetry={sessionsFailed}
          onRetry={onRetry}
        />
        {sessions.length > 0 && (
          <SessionsList
            sessions={sessions}
            disabled={
              actionsDisabled || revokePending
            }
            revokingToken={revokingToken}
            onRevoke={revokeSessionToken}
          />
        )}
      </div>
    </div>
  )
}
