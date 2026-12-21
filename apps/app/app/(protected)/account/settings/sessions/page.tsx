import { SettingsShell } from "@/components/settings"
import { SessionsClient } from "@/app/(protected)/account/settings/sessions/client"

export default function SessionsPage() {
  return (
    <SettingsShell
      title="Sessions"
      description="Manage your active sessions and signed-in devices."
    >
      <SessionsClient />
    </SettingsShell>
  )
}
