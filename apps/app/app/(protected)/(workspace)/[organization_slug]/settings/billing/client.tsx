"use client"

import { useQueryClient } from "@tanstack/react-query"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import { client } from "@/lib/client"
import {
  createOrganizationBillingPortal,
  startOrganizationCheckout,
} from "@/lib/organization-billing-actions"
import {
  organizationSubscriptionsQueryKey,
  useOrganizationSubscriptions,
} from "@/hooks/organizations/use-organization-subscriptions"
import { useOrganizationProSeats } from "@/hooks/organizations/use-organization-pro-seats"
import {
  organizationBillingState,
  organizationProSeatCapacity,
} from "@/lib/organization-billing-state"
import { workspaceBillingSettingsPath } from "@/lib/workspace-paths"
import type { BillingOrganization } from "@/components/settings/organization-billing-types"
import { OrganizationBilling } from "@/components/organizations/settings/billing/organization-billing.tsx"

export function OrganizationBillingClient({
  organization,
  billingReturn,
}: {
  organization: BillingOrganization
  billingReturn?: string | undefined
}) {
  const queryClient = useQueryClient()
  const canManage = hasManagingRole(organization.role)
  const subscriptions = useOrganizationSubscriptions({
    organizationId: organization.id,
    organizationSlug: organization.slug,
    canManage,
  })
  const subscriptionCount =
    subscriptions.data?.kind === "billing"
      ? subscriptions.data.subscriptions.length
      : subscriptions.data?.kind === "entitlement" &&
          subscriptions.data.proIncluded
        ? 1
        : 0
  const billingState = organizationBillingState({
    isPending: subscriptions.isPending,
    isError: subscriptions.isError,
    subscriptionCount,
  })
  const proSeatCapacity =
    subscriptions.data?.kind === "billing"
      ? organizationProSeatCapacity(subscriptions.data.subscriptions)
      : 0
  const proSeats = useOrganizationProSeats(
    organization,
    canManage && billingState === "subscribed"
  )
  const billingPath = workspaceBillingSettingsPath(organization.slug)

  async function startCheckout(seats: number) {
    const successUrl = new URL(billingPath, window.location.origin)
    successUrl.searchParams.set("billing", "success")
    const cancelUrl = new URL(billingPath, window.location.origin)
    cancelUrl.searchParams.set("billing", "cancelled")
    const url = await startOrganizationCheckout({
      organizationId: organization.id,
      seats,
      successUrl: successUrl.toString(),
      cancelUrl: cancelUrl.toString(),
    })
    window.location.assign(url)
  }

  async function openBillingPortal() {
    const url = await createOrganizationBillingPortal({
      organizationId: organization.id,
      returnUrl: new URL(billingPath, window.location.origin).toString(),
    })
    window.location.assign(url)
  }

  async function setProSeat(memberId: string, assigned: boolean) {
    await client.rpc.organization.setProSeatAssignment({
      slug: organization.slug,
      memberId,
      assigned,
    })
    await proSeats.refetch()
  }

  function retrySubscriptions() {
    void queryClient.invalidateQueries({
      queryKey: organizationSubscriptionsQueryKey(organization.id),
    })
  }

  return (
    <OrganizationBilling
      organization={organization}
      billingReturn={billingReturn}
      canManage={canManage}
      billingState={billingState}
      subscriptionsData={subscriptions.data}
      proSeatCapacity={proSeatCapacity}
      proSeatMembers={proSeats.data?.members ?? []}
      proSeatAssignedIds={proSeats.data?.assigned ?? new Set<string>()}
      proSeatsFetching={proSeats.isFetching}
      proSeatsFailed={proSeats.isError}
      onSetProSeat={setProSeat}
      onRetry={retrySubscriptions}
      onCheckout={startCheckout}
      onPortal={openBillingPortal}
    />
  )
}
