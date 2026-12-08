import Link from "next/link"

import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Pricing } from "@/components/pages/pricing"
import { NavSections } from "@/components/headers/nav-sections"

import { MultiSelectSpecimen } from "./multiselect-specimen"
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

function SyntheticTemplateCard({ hasPreview }: { hasPreview: boolean }) {
  return (
    <Card className="h-full rounded-sm">
      {hasPreview ? (
        <div
          role="img"
          aria-label="Illustrative template preview"
          className="aspect-video border-b border-border bg-muted p-5"
        >
          <div className="flex h-full flex-col gap-2 rounded-sm border border-border bg-card p-3">
            <span className="h-2 w-1/3 rounded-sm bg-muted-foreground/30" />
            <span className="h-2 w-2/3 rounded-sm bg-muted-foreground/20" />
            <span className="mt-auto h-8 rounded-sm border border-border bg-background" />
          </div>
        </div>
      ) : null}
      <CardHeader>
        <CardTitle>
          {hasPreview ? "Preview available" : "No preview image"}
        </CardTitle>
        <CardDescription>Synthetic catalogue item</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-copy-13 text-muted-foreground">
          Example description used to compare card height and information order.
        </p>
      </CardContent>
      <CardFooter className="mt-auto">
        <Button asChild variant="outline" size="sm">
          <Link href="/templates">View template</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}

export function TemplateCataloguePatternSpecimen() {
  return (
    <div className="space-y-6">
      <SpecimenPanel
        title="Synthetic catalogue grid"
        kind="Illustrative variation"
      >
        <p className="text-copy-14 text-muted-foreground">
          The four fixture cards are intentionally bounded to a clear two-axis
          comparison. The shipped catalogue adapts to one, two or three columns
          and sizes each row consistently.
        </p>
        <div
          className="grid grid-cols-1 grid-rows-4 gap-3 md:grid-cols-2 md:grid-rows-2"
          data-testid="synthetic-template-grid"
        >
          <SyntheticTemplateCard hasPreview />
          <SyntheticTemplateCard hasPreview={false} />
          <SyntheticTemplateCard hasPreview />
          <SyntheticTemplateCard hasPreview={false} />
        </div>
        <SourceNote>
          Current grid source: <code>TemplateGrid</code> uses{" "}
          <code>auto-rows-fr</code> to align card heights, with its responsive
          columns documented in{" "}
          <SourceLink href="https://github.com/deessejs/deessejs/blob/staging/apps/web/src/components/templates/template-grid.tsx">
            the shipped implementation
          </SourceLink>
          .
        </SourceNote>
      </SpecimenPanel>
      <SpecimenPanel
        title="Imageless detail acceptance target"
        kind="Illustrative variation"
      >
        <div
          data-testid="template-no-media-detail"
          className="grid gap-6 rounded-sm border border-border bg-background p-5 sm:grid-cols-[minmax(0,1fr)_16rem] sm:p-6"
        >
          <div className="space-y-4">
            <p className="text-label-13 text-muted-foreground">
              Synthetic template
            </p>
            <h3 className="text-heading-24">
              A detail page without preview media
            </h3>
            <p className="max-w-2xl text-copy-14 text-muted-foreground">
              When no preview exists, the title and description use the
              available width. No empty frame or reserved media height remains.
            </p>
            <Button asChild variant="outline">
              <Link href="/templates">Browse templates</Link>
            </Button>
          </div>
          <dl className="space-y-3 border-t border-border pt-4 text-copy-13 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
            <div>
              <dt className="text-muted-foreground">Category</dt>
              <dd className="font-medium">Synthetic example</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Preview</dt>
              <dd className="font-medium">Not provided</dd>
            </div>
          </dl>
        </div>
        <p className="text-copy-14 text-muted-foreground">
          Acceptance: inspect the full detail page at desktop and mobile widths.
          The synthetic target above omits the media region entirely.
        </p>
      </SpecimenPanel>
      <SpecimenPanel title="Current implementation note" kind="Shipped example">
        <p className="text-copy-14 text-muted-foreground">
          The current <code>TemplateHeroPreview</code> renders a bordered
          aspect-video wrapper even when the image is absent. That is a known
          gap against this acceptance target. This reference does not change the
          template catalogue or its detail flow.
        </p>
        <p className="text-copy-14 text-muted-foreground">
          See{" "}
          <SourceLink href="https://github.com/deessejs/deessejs/pull/715">
            PR #715
          </SourceLink>{" "}
          and the live{" "}
          <SourceLink href="/templates">template catalogue</SourceLink> before
          proposing a product fix.
        </p>
      </SpecimenPanel>
    </div>
  )
}

export function ApplicationTypeMultiSelectPatternSpecimen() {
  return (
    <div className="space-y-6">
      <SpecimenPanel
        title="Interactive checkbox multi-select"
        kind="Shipped example"
      >
        <p className="text-copy-14 text-muted-foreground">
          This is the existing project inquiry selector. Try it empty, choose
          one or more options, and clear the selection.
        </p>
        <MultiSelectSpecimen />
        <SourceNote>
          The trigger summarizes selected labels. The open menu uses checkbox
          items so each choice has a visible selected state.
        </SourceNote>
      </SpecimenPanel>
      <SpecimenPanel title="States to review" kind="Rule">
        <ul className="list-inside list-disc space-y-2 text-copy-14 text-muted-foreground">
          <li>Closed with zero selections and its validation message.</li>
          <li>Open with the highlighted keyboard item and checked choices.</li>
          <li>One and several selected values summarized in the trigger.</li>
          <li>
            Disabled or invalid states where the containing form requires them.
          </li>
        </ul>
        <p className="text-copy-14 text-muted-foreground">
          Use Space or Enter to open, arrow keys to move, Space to toggle, and
          Escape to close and return focus. Check the same flow at mobile width.
        </p>
      </SpecimenPanel>
      <SpecimenPanel title="Source boundary" kind="Shipped example">
        <p className="text-copy-14 text-muted-foreground">
          The selector reuses the actual project inquiry control. This visual
          reference adds no form submission, API call, registry lookup or
          persistence behavior.
        </p>
      </SpecimenPanel>
    </div>
  )
}
