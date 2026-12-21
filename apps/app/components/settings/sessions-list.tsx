"use client"

import { Button } from "@workspace/ui/components/button"
import type { useSessions } from "@/hooks/use-sessions"

const sessionExpiryFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
})

export type AccountSession = NonNullable<
  ReturnType<typeof useSessions>["data"]
>[number]

function SessionRow({
  session,
  disabled,
  signingOut,
  onRevoke,
}: {
  session: AccountSession
  disabled: boolean
  signingOut: boolean
  onRevoke: (token: AccountSession["token"]) => void
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border p-3">
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">{session.userAgent}</p>
          {session.isCurrent && (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800 dark:bg-green-900 dark:text-green-200">
              Current
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {session.ipAddress} · Expires{" "}
          {sessionExpiryFormatter.format(new Date(session.expiresAt))}
        </p>
      </div>
      {!session.isCurrent && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onRevoke(session.token)}
          disabled={disabled}
        >
          {signingOut ? "Signing out…" : "Sign out"}
        </Button>
      )}
    </div>
  )
}

export function SessionsList({
  sessions,
  disabled,
  revokingToken,
  onRevoke,
}: {
  sessions: AccountSession[]
  disabled: boolean
  revokingToken: AccountSession["token"] | undefined
  onRevoke: (token: AccountSession["token"]) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      {sessions.map((session) => (
        <SessionRow
          key={session.id}
          session={session}
          disabled={disabled}
          signingOut={revokingToken === session.token}
          onRevoke={onRevoke}
        />
      ))}
    </div>
  )
}
