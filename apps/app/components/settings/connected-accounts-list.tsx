"use client"

import type { ComponentProps } from "react"
import { useState } from "react"
import { toast } from "sonner"

import {
  LinkedAccountsStatus,
  LinkedAccountsListItems,
  LinkAccountButtons,
  UnlinkAccountDialog,
  type UnlinkConfirmation,
} from "@/components/settings/connected-account-parts"

type LinkedAccount = ComponentProps<
  typeof LinkedAccountsListItems
>["accounts"][number]

export function ConnectedAccountsList({
  sessionPending,
  hasSessionUser,
  userIdKnown,
  accounts,
  accountsPending,
  accountsError,
  accountsFailed,
  onRetry,
  unlinkingId,
  unlinkPending,
  onUnlink,
  onLinkSocial,
}: {
  sessionPending: boolean
  hasSessionUser: boolean
  userIdKnown: boolean
  accounts: LinkedAccount[]
  accountsPending: boolean
  accountsError: string | undefined
  accountsFailed: boolean
  onRetry: () => void
  unlinkingId: string | undefined
  unlinkPending: boolean
  onUnlink: (
    id: string,
    callbacks: { onSuccess: () => void; onError: (error: Error) => void }
  ) => void
  onLinkSocial: (provider: string) => Promise<unknown>
}) {
  const loading = sessionPending || (userIdKnown && accountsPending)
  const loadError =
    !sessionPending && !hasSessionUser
      ? "Your session is unavailable. Sign in again to view linked accounts."
      : accountsError
  const [unlinkConfirm, setUnlinkConfirm] = useState<UnlinkConfirmation | null>(
    null
  )
  const [linking, setLinking] = useState<string | null>(null)

  async function startAccountLink(provider: string) {
    setLinking(provider)
    try {
      await onLinkSocial(provider)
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
    onUnlink(unlinkConfirm.id, {
      onSuccess: () => setUnlinkConfirm(null),
      onError: (error) => toast.error(error.message),
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <LinkedAccountsStatus
        loading={loading && accounts.length === 0}
        error={!loading ? loadError : undefined}
        canRetry={accountsFailed}
        onRetry={onRetry}
      />
      {!loading && !loadError && (
        <LinkedAccountsListItems
          accounts={accounts}
          unlinkingId={unlinkingId}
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
        pending={unlinkPending}
        onClose={() => setUnlinkConfirm(null)}
        onConfirm={unlinkConfirmedAccount}
      />
    </div>
  )
}
