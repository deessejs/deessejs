"use client"

import { useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import type { useOrganizationSubscriptions } from "@/hooks/organizations/use-organization-subscriptions"
import type { OrganizationBillingState } from "@/lib/organization-billing-state"
import type { BillingOrganization } from "@/components/settings/organization-billing-types"

import {
  BillingDetails,
  BillingActions,
} from "@/components/settings/organization-billing-parts"

import {
  ProSeatManager,
  type ProSeatMember,
} from "@/components/organizations/settings/billing/organization-pro-seat-manager.tsx"

export function OrganizationBilling({
  organization,
  billingReturn,
  canManage,
  billingState,
  subscriptionsData,
  proSeatCapacity,
  proSeatMembers,
  proSeatAssignedIds,
  proSeatsFetching,
  proSeatsFailed,
  onSetProSeat,
  onRetry,
  onCheckout,
  onPortal,
}: {
  organization: BillingOrganization
  billingReturn?: string | undefined
  canManage: boolean
  billingState: OrganizationBillingState
  subscriptionsData: ReturnType<typeof useOrganizationSubscriptions>["data"]
  proSeatCapacity: number
  proSeatMembers: ProSeatMember[]
  proSeatAssignedIds: ReadonlySet<string>
  proSeatsFetching: boolean
  proSeatsFailed: boolean
  onSetProSeat: (memberId: string, assigned: boolean) => Promise<void>
  onRetry: () => void
  onCheckout: (seats: number) => Promise<void>
  onPortal: () => Promise<void>
}) {
  const [seatCount, setSeatCount] = useState(1)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function runAction(
    action: () => Promise<void>,
    fallbackMessage: string
  ) {
    setBusy(true)
    setActionError(null)
    try {
      await action()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : fallbackMessage)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Billing</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Manage the subscription for {organization.name}.
        </p>
      </header>

      {billingReturn === "success" && (
        <div className="rounded-md border p-4" role="status">
          <p className="font-medium">Checkout complete</p>
          <p className="text-sm text-muted-foreground">
            Subscription status may take a moment to update while Stripe
            confirms the payment.
          </p>
        </div>
      )}
      {billingReturn === "cancelled" && (
        <div className="rounded-md border p-4" role="status">
          <p className="font-medium">Checkout cancelled</p>
          <p className="text-sm text-muted-foreground">
            No subscription changes were made.
          </p>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Organization subscription</CardTitle>
          <CardDescription>
            {canManage
              ? "The checkout quantity sets purchased capacity. Owners and admins assign those seats to organization members."
              : "See whether DeesseJS Pro is included for this organization."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <BillingDetails
            state={billingState}
            canManage={canManage}
            data={subscriptionsData}
            onRetry={onRetry}
          />
          <BillingActions
            canManage={canManage}
            state={billingState}
            busy={busy}
            onCheckout={() =>
              void runAction(
                () =>
                  onCheckout(
                    Math.max(1, Math.min(100, Math.trunc(seatCount) || 1))
                  ),
                "Checkout is unavailable."
              )
            }
            onPortal={() =>
              void runAction(
                onPortal,
                "The billing portal could not be opened."
              )
            }
            seats={seatCount}
            onSeatsChange={setSeatCount}
          />
          {canManage && billingState === "subscribed" && (
            <ProSeatManager
              capacity={proSeatCapacity}
              members={proSeatMembers}
              assignedIds={proSeatAssignedIds}
              isFetching={proSeatsFetching}
              loadFailed={proSeatsFailed}
              onSetSeat={onSetProSeat}
            />
          )}
          {actionError && (
            <p className="text-sm text-destructive" role="alert">
              {actionError}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
