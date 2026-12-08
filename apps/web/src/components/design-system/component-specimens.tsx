import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Pricing } from "@/components/pages/pricing"
import { NavSections } from "@/components/headers/nav-sections"

import { SourceLink, SourceNote, SpecimenPanel } from "./common"

export function BadgesSpecimen() {
  return (
    <div className="space-y-6">
      <SpecimenPanel title="Shared badge variants" kind="Shipped example">
        <div className="flex flex-wrap items-center gap-3">
          <Badge>Default</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="outline">Metadata</Badge>
          <Badge variant="success">Recommended</Badge>
          <Badge variant="warning">Pending</Badge>
          <Badge variant="destructive">Failed</Badge>
        </div>
        <SourceNote>
          These are the current variants in <code>@workspace/ui</code>. Use the
          component source and{" "}
          <SourceLink href="https://storybook.deessejs.com">
            public Storybook
          </SourceLink>{" "}
          for the broader isolated component catalogue.
        </SourceNote>
      </SpecimenPanel>
      <SpecimenPanel
        title="Plan identity needs context"
        kind="Illustrative variation"
      >
        <div className="flex flex-wrap items-center gap-3 rounded-sm border border-border p-4">
          <Badge variant="outline">Pro</Badge>
          <div>
            <p className="text-label-14 font-medium">Pro plan</p>
            <p className="text-copy-13 text-muted-foreground">
              Example label only. Current terms and benefits remain on the
              pricing page.
            </p>
          </div>
        </div>
        <p className="text-copy-14 text-muted-foreground">
          A plan badge should identify its tier beside the plan name. This
          variation makes no entitlement or benefit claim.
        </p>
      </SpecimenPanel>
      <SpecimenPanel title="Meaning travels with the label" kind="Rule">
        <p className="text-copy-14 text-muted-foreground">
          Reserve status colors for status. Keep neutral metadata visually
          distinct from plan identity, and do not rely on color alone to
          communicate meaning.
        </p>
      </SpecimenPanel>
    </div>
  )
}

export function ControlsSpecimen() {
  return (
    <div className="space-y-6">
      <SpecimenPanel title="Buttons and focus" kind="Shipped example">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Create project</Button>
          <Button variant="secondary">Save changes</Button>
          <Button variant="outline">View details</Button>
          <Button variant="ghost">Edit settings</Button>
          <Button disabled>Invite member</Button>
        </div>
        <SourceNote>
          Tab to each button and confirm the focus indicator remains visible.
          The current component and <code>DESIGN.md</code> focus-ring rule
          differ; this page records the rule and current shipped behavior
          without changing either.
        </SourceNote>
      </SpecimenPanel>
      <SpecimenPanel title="Labeled form controls" kind="Shipped example">
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="reference-project-name"
              className="text-label-14 font-medium"
            >
              Project name
            </label>
            <Input
              id="reference-project-name"
              placeholder="Name your project"
            />
            <p className="text-copy-13 text-muted-foreground">
              Choose a name your team will recognize.
            </p>
          </div>
          <div className="space-y-2">
            <label
              htmlFor="reference-project-error"
              className="text-label-14 font-medium"
            >
              Work email
            </label>
            <Input
              id="reference-project-error"
              type="email"
              aria-invalid="true"
              aria-describedby="reference-project-error-message"
              defaultValue="not-an-email"
            />
            <p
              id="reference-project-error-message"
              className="text-copy-13 text-destructive"
            >
              Enter a valid work email address.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 border-t border-border pt-5">
          <label
            htmlFor="reference-checkbox"
            className="flex items-center gap-2 text-copy-14"
          >
            <Checkbox id="reference-checkbox" defaultChecked />
            Receive product updates
          </label>
          <label
            htmlFor="reference-checkbox-disabled"
            className="flex items-center gap-2 text-copy-14 text-muted-foreground"
          >
            <Checkbox id="reference-checkbox-disabled" disabled />
            Unavailable choice
          </label>
        </div>
      </SpecimenPanel>
      <SpecimenPanel title="Single-value selection" kind="Shipped example">
        <div className="max-w-sm space-y-2">
          <label
            className="text-label-14 font-medium"
            htmlFor="reference-project-kind"
          >
            Project type
          </label>
          <Select defaultValue="saas">
            <SelectTrigger
              id="reference-project-kind"
              aria-label="Project type"
            >
              <SelectValue placeholder="Choose a project type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="saas">SaaS product</SelectItem>
              <SelectItem value="api">API or backend</SelectItem>
              <SelectItem value="mobile">Mobile application</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="text-copy-14 text-muted-foreground">
          A regular Select chooses one option. For multiple choices, use the
          checkbox menu shown on the application-type pattern page.
        </p>
      </SpecimenPanel>
    </div>
  )
}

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
