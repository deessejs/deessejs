"use client"

import { useState } from "react"
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import {
  createOrganizationBillingPortal,
  startOrganizationCheckout,
} from "@/lib/organization-billing-actions"
import {
  organizationSubscriptionsQueryKey,
  useOrganizationSubscriptions,
} from "@/hooks/organizations/use-organization-subscriptions"
import {
  organizationBillingState,
  organizationProSeatCapacity,
} from "@/lib/organization-billing-state"
import { workspaceBillingSettingsPath } from "@/lib/workspace-paths"
import { client } from "@/lib/client"

import type { BillingOrganization } from "./organization-billing-types.js"


const billingDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
})

import { BillingDetails, BillingActions } from "./organization-billing-parts.js"

import { ProSeatManager } from "./organization-pro-seat-manager.js"

export function OrganizationBilling({
  organization,
  billingReturn,
}: {
  organization: BillingOrganization
  billingReturn?: string | undefined
}) {
  const queryClient = useQueryClient()
  const [seatCount, setSeatCount] = useState(1)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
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
  const billingPath = workspaceBillingSettingsPath(organization.slug)

  async function startCheckout() {
    setBusy(true)
    setActionError(null)
    try {
      const successUrl = new URL(billingPath, window.location.origin)
      successUrl.searchParams.set("billing", "success")
      const cancelUrl = new URL(billingPath, window.location.origin)
      cancelUrl.searchParams.set("billing", "cancelled")
      const url = await startOrganizationCheckout({
        organizationId: organization.id,
        seats: Math.max(1, Math.min(100, Math.trunc(seatCount) || 1)),
        successUrl: successUrl.toString(),
        cancelUrl: cancelUrl.toString(),
      })
      window.location.assign(url)
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Checkout is unavailable."
      )
    } finally {
      setBusy(false)
    }
  }

  async function openBillingPortal() {
    setBusy(true)
    setActionError(null)
    try {
      const url = await createOrganizationBillingPortal({
        organizationId: organization.id,
        returnUrl: new URL(billingPath, window.location.origin).toString(),
      })
      window.location.assign(url)
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "The billing portal could not be opened."
      )
    } finally {
      setBusy(false)
    }
  }

  function retry() {
    void queryClient.invalidateQueries({
      queryKey: organizationSubscriptionsQueryKey(organization.id),
    })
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
            data={subscriptions.data}
            onRetry={retry}
          />
          <BillingActions
            canManage={canManage}
            state={billingState}
            busy={busy}
            onCheckout={() => void startCheckout()}
            onPortal={() => void openBillingPortal()}
            seats={seatCount}
            onSeatsChange={setSeatCount}
          />
          {canManage && billingState === "subscribed" && (
            <ProSeatManager
              organization={organization}
              capacity={
                subscriptions.data?.kind === "billing"
                  ? organizationProSeatCapacity(
                      subscriptions.data.subscriptions
                    )
                  : 0
              }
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
