import { SettingsPage } from "@/components/settings"
import { DeleteAccountDialogContainer } from "@/containers/settings/account-forms"

export default function DeleteAccountPage() {
  return (
    <SettingsPage
      title="Delete account"
      description="Permanently remove your account and all associated data."
    >
      <DeleteAccountDialogContainer />
    </SettingsPage>
  )
}
