import type { LicenseType } from "@/lib/pricing"

/** Renders the public price label for a pricing card. */
export function PriceBlock({ price }: { price: LicenseType["price"] }) {
  if (price.kind === "free") {
    return (
      <p className="text-heading-32 tracking-tight text-foreground">Free</p>
    )
  }
  if (price.kind === "fixed") {
    return (
      <p className="text-heading-32 tracking-tight text-foreground">
        {price.amount}
      </p>
    )
  }
  return (
    <p className="text-heading-32 tracking-tight text-foreground">Custom</p>
  )
}
