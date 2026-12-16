import { SettingsShell } from "@/components/settings"
import { DeleteAccountClient } from "@/app/(protected)/account/settings/account/delete/client"

export default function DeleteAccountPage() {
  return (
    <SettingsShell
      title="Delete account"
      description="Permanently remove your account and all associated data."
    >
      <DeleteAccountClient />
    </SettingsShell>
  )
}
