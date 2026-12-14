import { SettingsCard, SettingsPage } from "@/components/settings"
import { SessionsTableContainer } from "@/containers/settings/account-sessions"

export default function SessionsPage() {
  return (
    <SettingsPage
      title="Sessions"
      description="Manage your active sessions and signed-in devices."
    >
      <SettingsCard
        title="Active sessions"
        description="These devices are currently signed in to your account."
      >
        <SessionsTableContainer />
      </SettingsCard>
    </SettingsPage>
  )
}
