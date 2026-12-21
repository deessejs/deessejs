import { AccountInvitationsClient } from "@/app/(protected)/account/invites/client"
import { SettingsShell } from "@/components/settings"

export default function InvitationsPage() {
  return (
    <SettingsShell
      title="Invitations"
      description="Review organization invitations sent to your verified email address."
    >
      <AccountInvitationsClient />
    </SettingsShell>
  )
}
