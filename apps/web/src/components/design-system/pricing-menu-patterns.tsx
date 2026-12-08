import Link from "next/link"

import { Button } from "@workspace/ui/components/button"
import { Pricing } from "@/components/pages/pricing"
import { NavSections } from "@/components/headers/nav-sections"

import { SourceLink, SourceNote, SpecimenPanel } from "./common"

export function PricingPatternSpecimen() {
  return (
    <div className="space-y-6">
      <SpecimenPanel title="Current offer row" kind="Shipped example">
        <p className="text-copy-14 text-muted-foreground">
          Rendered from the live pricing page components and offer data.
        </p>
        <div className="overflow-hidden rounded-sm border border-border">
          <Pricing.LicenseTypes proHref="/pricing" />
        </div>
      </SpecimenPanel>
      <SpecimenPanel title="Comparison stays in context" kind="Shipped example">
        <div className="overflow-hidden rounded-sm border border-border">
          <Pricing.Comparison />
        </div>
        <SourceNote>
          The comparison remains beside the Community, Pro and Enterprise offer
          row. Enterprise card copy comes from the current pricing source; this
          page adds no benefits or terms.
        </SourceNote>
      </SpecimenPanel>
      <SpecimenPanel title="Continue through the existing page" kind="Rule">
        <p className="text-copy-14 text-muted-foreground">
          The full page continues to the current Enterprise-ready content, FAQ
          and final CTA. Those sections and actions remain owned by the live
          route.
        </p>
        <Button asChild variant="outline">
          <Link href="/pricing">Open the full pricing page</Link>
        </Button>
        <p className="text-copy-13 text-muted-foreground">
          Review the{" "}
          <SourceLink href="https://github.com/deessejs/deessejs/pull/700">
            merged pricing change
          </SourceLink>{" "}
          alongside the current page. It preserved the comparison table.
        </p>
      </SpecimenPanel>
    </div>
  )
}

function ProductMenuExample({ variant }: { variant: "desktop" | "mobile" }) {
  return (
    <div className="rounded-md border border-border bg-background p-4">
      <NavSections
        pathname="/design-system/patterns/product-menu"
        variant={variant}
      />
    </div>
  )
}

export function ProductMenuPatternSpecimen() {
  return (
    <div className="space-y-6">
      <SpecimenPanel title="Desktop flyout" kind="Shipped example">
        <p className="text-copy-14 text-muted-foreground">
          Open Products or Resources to inspect the actual destination groups
          and item descriptions.
        </p>
        <ProductMenuExample variant="desktop" />
      </SpecimenPanel>
      <SpecimenPanel title="Mobile menu groups" kind="Shipped example">
        <div className="max-w-sm">
          <ProductMenuExample variant="mobile" />
        </div>
      </SpecimenPanel>
      <SpecimenPanel title="Availability and keyboard" kind="Rule">
        <ul className="list-inside list-disc space-y-2 text-copy-14 text-muted-foreground">
          <li>Keep group labels visible when menu content is open.</li>
          <li>Show “Coming soon” as a status, not as a destination.</li>
          <li>
            Check focus, Escape dismissal and focus return with a keyboard.
          </li>
        </ul>
      </SpecimenPanel>
    </div>
  )
}
