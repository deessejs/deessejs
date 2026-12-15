"use client"

import { client } from "@/lib/client"
import {
  useAuthorizedOAuthClients,
  useRemoveOAuthConsent,
} from "@/hooks/use-authorized-oauth-clients"
import {
  useLinkedAccounts,
  useUnlinkAccount,
} from "@/hooks/use-linked-accounts"
import { ConnectedAccountsList } from "@/components/settings/connected-accounts-list"
import { AuthorizedOAuthClients } from "@/components/settings/authorized-oauth-clients"
import { SettingsCard, SettingsShell } from "@/components/settings"

export default function ConnectionsPage() {
  const { data: session, isPending: sessionPending } = client.auth.useSession()
  const userId = session?.user.id
  const accountsQuery = useLinkedAccounts(userId)
  const unlinkAccount = useUnlinkAccount(userId)
  const { query: clientsQuery, isSessionPending } = useAuthorizedOAuthClients()
  const removeConsent = useRemoveOAuthConsent()

  return (
    <SettingsShell
      title="Connections"
      description="Manage linked social accounts and apps connected to your DeesseJS account."
    >
      <SettingsCard
        title="Linked accounts"
        description="Connect your social accounts for easier sign-in."
      >
        <ConnectedAccountsList
          sessionPending={sessionPending}
          hasSessionUser={Boolean(session?.user)}
          userIdKnown={userId !== undefined}
          accounts={accountsQuery.data ?? []}
          accountsPending={accountsQuery.isPending}
          accountsError={accountsQuery.error?.message}
          accountsFailed={accountsQuery.isError}
          onRetry={() => void accountsQuery.refetch()}
          unlinkingId={
            unlinkAccount.isPending ? unlinkAccount.variables : undefined
          }
          unlinkPending={unlinkAccount.isPending}
          onUnlink={(id, callbacks) => unlinkAccount.mutate(id, callbacks)}
          onLinkSocial={(provider) => client.auth.linkSocial({ provider })}
        />
      </SettingsCard>
      <SettingsCard
        title="Authorized apps"
        description="Review and remove saved consent for connected apps. Previously issued access tokens may remain valid until they expire."
      >
        <AuthorizedOAuthClients
          query={clientsQuery}
          isSessionPending={isSessionPending}
          removePending={removeConsent.isPending}
          removingId={removeConsent.variables}
          onRemove={(id) => removeConsent.mutate(id)}
        />
      </SettingsCard>
    </SettingsShell>
  )
}
