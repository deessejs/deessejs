import { AccountInvitations } from "@/app/(protected)/account/invites/account-invitations"
import { SettingsShell } from "@/components/settings"

export default function InvitationsPage() {
  return (
    <SettingsShell
      title="Invitations"
      description="Review organization invitations sent to your verified email address."
    >
      <AccountInvitations />
    </SettingsShell>
  )
}
