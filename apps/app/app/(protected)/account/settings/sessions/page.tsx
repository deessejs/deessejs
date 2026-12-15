"use client"

import { client } from "@/lib/client"
import {
  useRevokeOtherSessions,
  useRevokeSession,
  useSessions,
} from "@/hooks/use-sessions"
import { SessionsTable } from "@/components/settings/sessions-table"
import { SettingsCard, SettingsShell } from "@/components/settings"

export default function SessionsPage() {
  const { data: currentUserSession, isPending: sessionPending } =
    client.auth.useSession()
  const userId = currentUserSession?.user.id
  const sessionsQuery = useSessions(userId)
  const revokeSession = useRevokeSession(userId)
  const revokeOtherSessions = useRevokeOtherSessions(userId)

  return (
    <SettingsShell
      title="Sessions"
      description="Manage your active sessions and signed-in devices."
    >
      <SettingsCard
        title="Active sessions"
        description="These devices are currently signed in to your account."
      >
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
          revokingToken={
            revokeSession.isPending ? revokeSession.variables : undefined
          }
          revokeOtherPending={revokeOtherSessions.isPending}
          onRevokeSession={(token, callbacks) =>
            revokeSession.mutate(token, callbacks)
          }
          onRevokeOthers={(callbacks) =>
            revokeOtherSessions.mutate(undefined, callbacks)
          }
        />
      </SettingsCard>
    </SettingsShell>
  )
}
