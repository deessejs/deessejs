"use client"

import { client } from "@/lib/client"
import { useState } from "react"
import { toast } from "sonner"
import {
  useLinkedAccounts,
  useUnlinkAccount,
} from "@/hooks/use-linked-accounts"

import {
  LinkedAccountsStatus, LinkedAccountsListItems, LinkAccountButtons,
  UnlinkAccountDialog, type UnlinkConfirmation,
} from "@/components/settings/connected-account-parts"

export function ConnectedAccountsList() {
  const { data: session, isPending: sessionPending } = client.auth.useSession()
  const userId = session?.user.id
  const accountsQuery = useLinkedAccounts(userId)
  const unlinkAccount = useUnlinkAccount(userId)
  const accounts = accountsQuery.data ?? []
  const loading =
    sessionPending || (userId !== undefined && accountsQuery.isPending)
  const loadError =
    !sessionPending && !session?.user
      ? "Your session is unavailable. Sign in again to view linked accounts."
      : accountsQuery.error?.message
  const [unlinkConfirm, setUnlinkConfirm] = useState<UnlinkConfirmation | null>(
    null
  )
  const [linking, setLinking] = useState<string | null>(null)

  async function startAccountLink(provider: string) {
    setLinking(provider)
    try {
      await client.auth.linkSocial({ provider })
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to link account"
      toast.error(message)
    } finally {
      setLinking(null)
    }
  }

  function unlinkConfirmedAccount() {
    if (!unlinkConfirm) return
    unlinkAccount.mutate(unlinkConfirm.id, {
      onSuccess: () => setUnlinkConfirm(null),
      onError: (error) => toast.error(error.message),
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <LinkedAccountsStatus
        loading={loading && accounts.length === 0}
        error={!loading ? loadError : undefined}
        canRetry={accountsQuery.isError}
        onRetry={() => void accountsQuery.refetch()}
      />
      {!loading && !loadError && (
        <LinkedAccountsListItems
          accounts={accounts}
          unlinkingId={
            unlinkAccount.isPending ? unlinkAccount.variables : undefined
          }
          onUnlink={(account) =>
            setUnlinkConfirm({ id: account.id, provider: account.providerId })
          }
        />
      )}
      <LinkAccountButtons
        accounts={accounts}
        disabled={loading || loadError !== undefined}
        linkingProvider={linking}
        onLink={(provider) => void startAccountLink(provider)}
      />
      <UnlinkAccountDialog
        confirmation={unlinkConfirm}
        pending={unlinkAccount.isPending}
        onClose={() => setUnlinkConfirm(null)}
        onConfirm={unlinkConfirmedAccount}
      />
    </div>
  )
}
