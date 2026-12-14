import {
  SettingsCard,
  SettingsShell,
} from "@/components/settings"
import { ConnectedAccountsListContainer } from "@/app/(protected)/account/settings/connections/account-connections"
import { AuthorizedOAuthClients } from "@/app/(protected)/account/settings/connections/authorized-oauth-clients"

export default function ConnectionsPage() {
  return (
    <SettingsShell
      title="Connections"
      description="Manage linked social accounts and apps connected to your DeesseJS account."
    >
      <SettingsCard
        title="Linked accounts"
        description="Connect your social accounts for easier sign-in."
      >
        <ConnectedAccountsListContainer />
      </SettingsCard>
      <SettingsCard
        title="Authorized apps"
        description="Review and remove saved consent for connected apps. Previously issued access tokens may remain valid until they expire."
      >
        <AuthorizedOAuthClients />
      </SettingsCard>
    </SettingsShell>
  )
}
