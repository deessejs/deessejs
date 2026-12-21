import { AuthContainer } from "@/components/auth/container"
import { AcceptInvitationClient } from "@/app/(unprotected)/(auth)/accept-invitation/[invitation_id]/client"

export default async function Page({
  params,
}: {
  params: Promise<{ invitation_id: string }>
}) {
  const { invitation_id } = await params

  return (
    <AuthContainer.Root>
      <AuthContainer.Content>
        <AcceptInvitationClient invitationId={invitation_id} />
      </AuthContainer.Content>
    </AuthContainer.Root>
  )
}
