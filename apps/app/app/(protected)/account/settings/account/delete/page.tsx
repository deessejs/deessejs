import { SettingsShell } from "@/components/settings"
import { DeleteAccountDialogContainer } from "@/app/(protected)/account/settings/account-forms"

export default function DeleteAccountPage() {
  return (
    <SettingsShell
      title="Delete account"
      description="Permanently remove your account and all associated data."
    >
      <DeleteAccountDialogContainer />
    </SettingsShell>
  )
}
