"use client"

import { use, useState } from "react"
import { useRouter } from "next/navigation"
import { queryOptions, useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { client } from "@/lib/client"
import { workspaceHomePath } from "@/lib/workspace-paths"
import { AuthContainer } from "@/components/auth/container"
import { InvitationPresentation } from "@/components/organizations/invitation-presentation"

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

export default function Page({
  params,
}: {
  params: Promise<{ invitation_id: string }>
}) {
  const { invitation_id } = use(params)
  const router = useRouter()
  const session = client.auth.useSession()
  const [submitting, setSubmitting] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const invitationPath = `/accept-invitation/${encodeURIComponent(invitation_id)}`
  const signedInUser = session.data?.user
  const invitationQuery = useQuery(
    invitationQueryOptions(invitation_id, signedInUser?.id)
  )
  const invitation = invitationQuery.data ?? null
  const loading = Boolean(signedInUser) && invitationQuery.isPending
  const displayedFailure = failure ?? invitationQuery.error?.message ?? null

  async function accept() {
    setSubmitting(true)
    setFailure(null)
    try {
      const { error } = await client.auth.organization.acceptInvitation({
        invitationId: invitation_id,
      })
      if (error) {
        setFailure(error.message ?? "The invitation could not be accepted.")
        return
      }
      if (invitation)
        router.replace(workspaceHomePath(invitation.organizationSlug))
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
    <AuthContainer.Root>
      <AuthContainer.Content>
        <InvitationPresentation
          invitationId={invitation_id}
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
      </AuthContainer.Content>
    </AuthContainer.Root>
  )
}
