"use client"

import { client } from "@/lib/client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { queryOptions, useQuery } from "@tanstack/react-query"
import { toast } from "sonner"

import { workspaceHomePath } from "@/lib/workspace-paths"

import type { InvitationDetails } from "./invitation-types.js"


function invitationQueryOptions(invitationId: string, userId?: string) {
  return queryOptions({
    queryKey: ["organization-invitation", invitationId, userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await client.auth.organization.getInvitation({
        query: { id: invitationId },
      })
      if (error || !data) {
        throw new Error(error?.message ?? "This invitation is unavailable.")
      }
      return data
    },
  })
}

export function AcceptInvitation({ invitationId }: { invitationId: string }) {
  const router = useRouter()
  const session = client.auth.useSession()
  const [submitting, setSubmitting] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const invitationPath = `/accept-invitation/${encodeURIComponent(invitationId)}`
  const signedInUser = session.data?.user
  const invitationQuery = useQuery(
    invitationQueryOptions(invitationId, signedInUser?.id)
  )
  const invitation = invitationQuery.data ?? null
  const loading = Boolean(signedInUser) && invitationQuery.isPending
  const displayedFailure = failure ?? invitationQuery.error?.message ?? null

  async function accept() {
    setSubmitting(true)
    setFailure(null)
    try {
      const { error } = await client.auth.organization.acceptInvitation({
        invitationId,
      })
      if (error) {
        setFailure(error.message ?? "The invitation could not be accepted.")
        return
      }
      if (invitation) router.replace(workspaceHomePath(invitation.organizationSlug))
    } catch {
      setFailure("The invitation could not be accepted.")
    } finally {
      setSubmitting(false)
    }
  }

  async function sendVerification() {
    if (!signedInUser) return
    try {
      const { error } = await client.auth.sendVerificationEmail({
        email: signedInUser.email,
        callbackURL: invitationPath,
      })
      if (error) {
        setFailure(error.message ?? "The verification email could not be sent.")
      } else {
        setFailure(null)
        toast.success("Verification email sent. Check your inbox.")
      }
    } catch {
      setFailure("The verification email could not be sent.")
    }
  }

  async function switchAccount() {
    try {
      await client.auth.signOut()
      router.refresh()
    } catch {
      setFailure("Could not sign out of this account.")
    }
  }

  return (
    <InvitationPresentation
      invitationId={invitationId}
      invitationPath={invitationPath}
      user={signedInUser}
      invitation={invitation}
      loading={loading}
      submitting={submitting}
      failure={displayedFailure}
      onAccept={() => void accept()}
      onSendVerification={() => void sendVerification()}
      onSwitchAccount={() => void switchAccount()}
    />
  )
}

function InvitationPresentation({
  invitationId,
  iimport { InvitationPresentation } from "./invitation-presentation.js"
