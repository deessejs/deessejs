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

import { SourceLink, SourceNote, SpecimenPanel } from "./common"

function NavigationSpecimen({ variant }: { variant: "desktop" | "mobile" }) {
  return (
    <div className="overflow-hidden rounded-md border border-border bg-background p-4">
      <NavSections
        pathname="/design-system/components/navigation"
        variant={variant}
      />
    </div>
  )
}

export function NavigationSpecimenPage() {
  return (
    <div className="space-y-6">
      <SpecimenPanel title="Desktop navigation" kind="Shipped example">
        <p className="text-copy-14 text-muted-foreground">
          Open Products or Resources to inspect the live group labels,
          descriptions, available links and coming-soon items.
        </p>
        <NavigationSpecimen variant="desktop" />
      </SpecimenPanel>
      <SpecimenPanel title="Mobile navigation" kind="Shipped example">
        <p className="text-copy-14 text-muted-foreground">
          The mobile counterpart uses the same navigation data in expandable
          groups.
        </p>
        <div className="max-w-sm">
          <NavigationSpecimen variant="mobile" />
        </div>
      </SpecimenPanel>
      <SpecimenPanel title="Keyboard and availability" kind="Rule">
        <p className="text-copy-14 text-muted-foreground">
          Use Tab and arrow keys to reach and open a menu. Verify focus is
          visible, Escape closes an open menu, and a “Coming soon” label does
          not look like a working link.
        </p>
      </SpecimenPanel>
    </div>
  )
}

export function CardsSpecimen() {
  return (
    <div className="space-y-6">
      <SpecimenPanel title="Card anatomy" kind="Shipped example">
        <Card className="max-w-lg">
          <CardHeader>
            <CardTitle>Workspace activity</CardTitle>
            <CardDescription>
              Keep the summary close to its supporting detail.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-copy-14 text-muted-foreground">
              Last deployment completed 12 minutes ago.
            </p>
          </CardContent>
          <CardFooter className="justify-between gap-3">
            <span className="text-copy-13 text-muted-foreground">
              Production
            </span>
            <Button variant="outline" size="sm">
              View deployment
            </Button>
          </CardFooter>
        </Card>
      </SpecimenPanel>
      <SpecimenPanel title="Current pricing hierarchy" kind="Shipped example">
        <p className="text-copy-14 text-muted-foreground">
          These are the current public offer cards and claims, rendered from the
          pricing page components.
        </p>
        <div className="overflow-hidden rounded-sm border border-border">
          <Pricing.LicenseTypes proHref="/pricing" />
        </div>
        <SourceNote>
          Offer copy and CTA destinations remain owned by{" "}
          <SourceLink href="/pricing">the live pricing page</SourceLink>. This
          reference adds no plan benefits. The live comparison and FAQ continue
          on that route.
        </SourceNote>
      </SpecimenPanel>
      <SpecimenPanel title="Card review order" kind="Rule">
        <ul className="list-inside list-disc space-y-2 text-copy-14 text-muted-foreground">
          <li>Put the title before the explanation.</li>
          <li>Keep the action close to the decision it supports.</li>
          <li>Use one surface and border family within a view.</li>
          <li>Check card height and action alignment at mobile widths.</li>
        </ul>
      </SpecimenPanel>
    </div>
  )
}
