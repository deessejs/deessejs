import { SettingsShell } from "@/components/settings"
import { SessionsClient } from "./client"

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
