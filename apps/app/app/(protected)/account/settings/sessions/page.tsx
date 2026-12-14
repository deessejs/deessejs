import { SettingsCard, SettingsShell } from "@/components/settings"
import { SessionsTableContainer } from "@/app/(protected)/account/settings/sessions/account-sessions"

export default function SessionsPage() {
  return (
    <SettingsShell
      title="Sessions"
      description="Manage your active sessions and signed-in devices."
    >
      <SettingsCard
        title="Active sessions"
        description="These devices are currently signed in to your account."
      >
        <SessionsTableContainer />
      </SettingsCard>
    </SettingsShell>
  )
}
