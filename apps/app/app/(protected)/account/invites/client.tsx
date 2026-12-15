"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "@/lib/client"
import { workspaceHomePath } from "@/lib/workspace-paths"
import { AccountInvitations } from "@/components/settings/account-invitations.tsx"

const invitationsQuery = queryOptions({
  queryKey: ["account-invitations"],
  queryFn: () => client.rpc.organization.accountInvitations(),
})

export function AccountInvitationsClient() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const session = client.auth.useSession()
  const query = useQuery(invitationsQuery)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [processed, setProcessed] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)

  async function respond(
    invitationId: string,
    action: "accept" | "decline",
    slug: string
  ) {
    setBusyId(invitationId)
    setFailure(null)
    setProcessed(null)
    try {
      const result =
        action === "accept"
          ? await client.auth.organization.acceptInvitation({ invitationId })
          : await client.auth.organization.rejectInvitation({ invitationId })
      if (result.error) {
        setFailure(
          result.error.message ??
            "The invitation could not be " +
              (action === "accept" ? "accepted." : "declined.")
        )
        return
      }
      setProcessed(
        "Invitation " + (action === "accept" ? "accepted." : "declined.")
      )
      await queryClient.invalidateQueries({
        queryKey: invitationsQuery.queryKey,
      })
      if (action === "accept") router.push(workspaceHomePath(slug))
    } catch {
      setFailure(
        "The invitation could not be " +
          (action === "accept" ? "accepted." : "declined.") +
          " It may have expired or already been processed."
      )
      await queryClient.invalidateQueries({
        queryKey: invitationsQuery.queryKey,
      })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <AccountInvitations
      emailVerified={session.data?.user.emailVerified === true}
      invitations={query.data ?? []}
      isPending={query.isPending}
      isError={query.isError}
      busyId={busyId}
      processed={processed}
      failure={failure}
      onRetry={() => void query.refetch()}
      onRespond={(invitationId, action, slug) =>
        void respond(invitationId, action, slug)
      }
    />
  )
}
