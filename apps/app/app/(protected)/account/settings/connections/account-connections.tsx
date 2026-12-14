"use client"

import { client } from "@/lib/client"
import { useLinkedAccounts, useUnlinkAccount } from "@/hooks/use-linked-accounts"
import { ConnectedAccountsList } from "@/components/settings/connected-accounts-list"

export function ConnectedAccountsListContainer() {
  const { data: session, isPending: sessionPending } = client.auth.useSession()
  const userId = session?.user.id
  const accountsQuery = useLinkedAccounts(userId)
  const unlinkAccount = useUnlinkAccount(userId)
  return (
    <ConnectedAccountsList
      sessionPending={sessionPending}
      hasSessionUser={Boolean(session?.user)}
      userIdKnown={userId !== undefined}
      accounts={accountsQuery.data ?? []}
      accountsPending={accountsQuery.isPending}
      accountsError={accountsQuery.error?.message}
      accountsFailed={accountsQuery.isError}
      onRetry={() => void accountsQuery.refetch()}
      unlinkingId={unlinkAccount.isPending ? unlinkAccount.variables : undefined}
      unlinkPending={unlinkAccount.isPending}
      onUnlink={(id, callbacks) => unlinkAccount.mutate(id, callbacks)}
      onLinkSocial={(provider) => client.auth.linkSocial({ provider })}
    />
  )
}
