"use client"

import { client } from "@/lib/client"
import {
  useRevokeOtherSessions,
  useRevokeSession,
  useSessions,
} from "@/hooks/use-sessions"
import { SessionsTable } from "@/components/settings/sessions-table"

export function SessionsTableContainer() {
  const { data: currentUserSession, isPending: sessionPending } =
    client.auth.useSession()
  const userId = currentUserSession?.user.id
  const sessionsQuery = useSessions(userId)
  const revokeSession = useRevokeSession(userId)
  const revokeOtherSessions = useRevokeOtherSessions(userId)
  return (
    <SessionsTable
      sessionPending={sessionPending}
      hasSessionUser={Boolean(currentUserSession?.user)}
      userIdKnown={userId !== undefined}
      sessions={sessionsQuery.data ?? []}
      sessionsPending={sessionsQuery.isPending}
      sessionsError={sessionsQuery.error?.message}
      sessionsFailed={sessionsQuery.isError}
      onRetry={() => void sessionsQuery.refetch()}
      revokePending={revokeSession.isPending}
      revokingToken={revokeSession.isPending ? revokeSession.variables : undefined}
      revokeOtherPending={revokeOtherSessions.isPending}
      onRevokeSession={(token, callbacks) => revokeSession.mutate(token, callbacks)}
      onRevokeOthers={(callbacks) => revokeOtherSessions.mutate(undefined, callbacks)}
    />
  )
}
