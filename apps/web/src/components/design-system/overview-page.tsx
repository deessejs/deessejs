import Link from "next/link"

import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import { REFERENCE_NAV_GROUPS, REFERENCE_PAGES } from "./data"
import { SourceLink, SourceNote, SpecimenPanel } from "./common"

const DESIGN_SOURCE =
  "https://github.com/deessejs/deessejs/blob/staging/DESIGN.md"

function EvidenceLegend() {
  const items = [
    {
      label: "Rule",
      detail:
        "Normative guidance from DESIGN.md or an accepted pattern criterion.",
    },
    {
      label: "Shipped example",
      detail: "Current shared UI or a currently rendered product example.",
    },
    {
      label: "Illustrative variation",
      detail: "A synthetic teaching example that is not a supported variant.",
    },
  ] as const

  return (
    <div className="grid gap-3 md:grid-cols-3">
      {items.map((item) => (
        <div
          key={item.label}
          className="space-y-2 rounded-sm border border-border p-4"
        >
          <p className="text-label-14 font-medium">{item.label}</p>
          <p className="text-copy-13 text-muted-foreground">{item.detail}</p>
        </div>
      ))}
    </div>
  )
}

function OverviewSpecimen() {
  return (
    <div
      className="grid grid-cols-1 gap-3 md:grid-cols-3"
      data-testid="reference-overview-specimen"
    >
      {[
        { title: "Foundation", detail: "Semantic roles and spacing" },
        { title: "Component", detail: "A shared control in its states" },
        { title: "Pattern", detail: "A complete product decision" },
      ].map((item) => (
        <Card key={item.title} size="sm" className="rounded-sm">
          <CardHeader>
            <CardTitle>{item.title}</CardTitle>
            <CardDescription>{item.detail}</CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant="outline">Reference example</Badge>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export function OverviewPage() {
  return (
    <div className="space-y-8">
      <SpecimenPanel title="How to read this reference" kind="Rule">
        <EvidenceLegend />
        <SourceNote>
          <SourceLink href={DESIGN_SOURCE}>DESIGN.md</SourceLink> remains the
          normative cross-product specification. If a shipped example conflicts
          with a rule, this page names the difference instead of treating
          implementation as approval.
        </SourceNote>
      </SpecimenPanel>
      <SpecimenPanel
        title="One hierarchy at two widths"
        kind="Illustrative variation"
      >
        <p className="text-copy-14 text-muted-foreground">
          This synthetic overview uses shared Card and Badge primitives. Resize
          the page to compare the one-column mobile layout with the wider
          three-column arrangement.
        </p>
        <OverviewSpecimen />
      </SpecimenPanel>
      <section className="space-y-4" aria-labelledby="reference-groups-heading">
        <div className="space-y-2">
          <h2 id="reference-groups-heading" className="text-heading-24">
            Browse the reference
          </h2>
          <p className="text-copy-14 text-muted-foreground">
            Choose a foundation, a shared component or a current web pattern.
          </p>
        </div>
        <GroupCards />
      </section>
      <SpecimenPanel title="Related references" kind="Shipped example">
        <ul className="grid gap-3 text-copy-14 sm:grid-cols-2">
          <li>
            <SourceLink href={DESIGN_SOURCE}>
              Normative rules in DESIGN.md
            </SourceLink>
          </li>
          <li>
            <SourceLink href="https://storybook.deessejs.com">
              Interactive shared UI in Storybook
            </SourceLink>
          </li>
          <li>
            <SourceLink href="https://deessejs.com/components">
              Installable Components catalogue
            </SourceLink>
          </li>
          <li>
            <SourceLink href="https://deessejs.com/sections">
              Installable Sections catalogue
            </SourceLink>
          </li>
        </ul>
        <p className="text-copy-13 text-muted-foreground">
          The Components and Sections registry and Storybook remain separate,
          linked products. This reference does not execute or publish registry
          code.
        </p>
      </SpecimenPanel>
      <SpecimenPanel title="Keep the product journey intact" kind="Rule">
        <p className="text-copy-14 text-muted-foreground">
          Use these examples to review a proposed change. Preserve the current
          route, copy meaning, actions, focus flow, selection behavior and
          recovery paths unless a product task explicitly changes them.
        </p>
      </SpecimenPanel>
    </div>
  )
}

function GroupCards() {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {REFERENCE_NAV_GROUPS.filter((group) => group.title !== "Overview").map(
        (group) => {
          const page = REFERENCE_PAGES[group.indexId]
          const firstItem = group.pageIds[0]
          return (
            <Link
              key={group.title}
              href={page.path}
              className="group rounded-sm border border-border bg-card p-5 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <p className="text-label-12 text-muted-foreground">
                {group.title}
              </p>
              <h3 className="mt-2 text-heading-20">{page.title}</h3>
              <p className="mt-2 text-copy-13 text-muted-foreground">
                {page.description}
              </p>
              {firstItem ? (
                <p className="mt-5 text-label-13 text-foreground group-hover:underline">
                  Start with {REFERENCE_PAGES[firstItem].title}
                </p>
              ) : null}
            </Link>
          )
        }
      )}
    </div>
  )
}
