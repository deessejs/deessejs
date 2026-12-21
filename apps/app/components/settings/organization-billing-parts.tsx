"use client"

import { CreditCardIcon } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Skeleton } from "@workspace/ui/components/skeleton"
import type { organizationBillingState } from "@/lib/organization-billing-state"
import type { useOrganizationSubscriptions } from "@/hooks/organizations/use-organization-subscriptions"

const billingDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
})

export function BillingDetails({
  state,
  canManage,
  data,
  onRetry,
}: {
  state: ReturnType<typeof organizationBillingState>
  canManage: boolean
  data: ReturnType<typeof useOrganizationSubscriptions>["data"]
  onRetry: () => void
}) {
  if (state === "loading")
    return (
      <Skeleton className="h-5 w-48" aria-label="Loading billing details" />
    )
  if (state === "unavailable")
    return (
      <div className="rounded-md border border-destructive p-4" role="alert">
        <p className="font-medium">Billing is unavailable</p>
        <p className="text-sm text-muted-foreground">
          Stripe may not be configured, or the billing service could not be
          reached. You can retry in a moment.
        </p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Retry
        </Button>
      </div>
    )
  if (state === "empty")
    return (
      <p className="text-sm text-muted-foreground">
        {canManage
          ? "No subscription is configured for this organization."
          : "This organization does not include DeesseJS Pro."}
      </p>
    )
  if (data?.kind === "entitlement")
    return (
      <p className="text-sm">
        {data.proIncluded
          ? "DeesseJS Pro is included for this organization."
          : "This organization does not include DeesseJS Pro."}
      </p>
    )
  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      {(data?.subscriptions ?? []).map((subscription) => (
        <div key={subscription.id} className="rounded-md border p-4">
          <p className="font-medium">{subscription.plan}</p>
          <p className="text-sm text-muted-foreground">
            {subscription.status}
            {subscription.cancelAtPeriodEnd ? " · Cancels at period end" : ""}
            {subscription.periodEnd
              ? ` · Period ends ${billingDateFormatter.format(subscription.periodEnd)}`
              : ""}
          </p>
        </div>
      ))}
    </div>
  )
}

export function BillingActions({
  canManage,
  state,
  busy,
  onCheckout,
  onPortal,
  seats,
  onSeatsChange,
}: {
  canManage: boolean
  state: ReturnType<typeof organizationBillingState>
  busy: boolean
  onCheckout: () => void
  onPortal: () => void
  seats: number
  onSeatsChange: (value: number) => void
}) {
  if (!canManage)
    return (
      <p className="text-sm text-muted-foreground">
        Only organization owners and admins can manage billing.
      </p>
    )
  if (state === "loading" || state === "unavailable") return null
  return (
    <div className="flex flex-wrap gap-2">
      {state === "empty" ? (
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <Label htmlFor="pro-seat-count">Developer seats</Label>
            <Input
              id="pro-seat-count"
              type="number"
              min={1}
              max={100}
              value={seats}
              onChange={(event) => onSeatsChange(Number(event.target.value))}
              className="w-28"
            />
          </div>
          <Button disabled={busy} onClick={onCheckout}>
            Continue to checkout
          </Button>
        </div>
      ) : (
        <Button variant="outline" disabled={busy} onClick={onPortal}>
          <CreditCardIcon className="size-4" aria-hidden />
          Manage billing
        </Button>
      )}
    </div>
  )
}
