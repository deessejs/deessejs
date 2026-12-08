import Link from "next/link"

import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import {
  REFERENCE_NAV_GROUPS,
  REFERENCE_PAGES,
  getParentPageId,
  type ReferencePageId,
} from "./data"
import { SpecimenPanel, SourceLink, SourceNote } from "./common"
import {
  ColorFoundation,
  SpacingFoundation,
  SurfacesFoundation,
  TypographyFoundation,
} from "./foundation-specimens"
import {
  BadgesSpecimen,
  CardsSpecimen,
  ControlsSpecimen,
  NavigationSpecimenPage,
} from "./component-specimens"
import {
  ApplicationTypeMultiSelectPatternSpecimen,
  PricingPatternSpecimen,
  ProductMenuPatternSpecimen,
  TemplateCataloguePatternSpecimen,
} from "./pattern-specimens"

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

function OverviewPage() {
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

function IndexPage({ id }: { id: "foundations" | "components" | "patterns" }) {
  const group = REFERENCE_NAV_GROUPS.find((item) => item.indexId === id)
  if (!group) return null

  return (
    <div className="space-y-8">
      <section className="space-y-4" aria-labelledby="group-pages-heading">
        <h2 id="group-pages-heading" className="text-heading-24">
          Pages in {group.title.toLowerCase()}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {group.pageIds.map((pageId) => {
            const page = REFERENCE_PAGES[pageId]
            return (
              <Link
                key={page.id}
                href={page.path}
                className="rounded-sm border border-border bg-card p-5 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <h3 className="text-heading-16">{page.title}</h3>
                <p className="mt-2 text-copy-13 text-muted-foreground">
                  {page.description}
                </p>
              </Link>
            )
          })}
        </div>
      </section>
      {id === "foundations" ? (
        <SpecimenPanel title="Foundation workflow" kind="Rule">
          <ol className="list-inside list-decimal space-y-2 text-copy-14 text-muted-foreground">
            <li>Find the token or layout rule in DESIGN.md.</li>
            <li>
              Compare the real shared CSS and current page implementation.
            </li>
            <li>
              Review the same content at desktop and mobile widths, in both
              themes when relevant.
            </li>
          </ol>
        </SpecimenPanel>
      ) : null}
      {id === "components" ? (
        <SpecimenPanel title="Component ownership" kind="Shipped example">
          <p className="text-copy-14 text-muted-foreground">
            Shared primitives are implemented in <code>packages/ui</code>. This
            reference displays those primitives and the existing marketing
            navigation; it does not add another component library.
          </p>
          <p className="text-copy-14 text-muted-foreground">
            For isolated interaction and component documentation, continue to{" "}
            <SourceLink href="https://storybook.deessejs.com">
              the public Storybook
            </SourceLink>
            .
          </p>
        </SpecimenPanel>
      ) : null}
      {id === "patterns" ? (
        <SpecimenPanel title="Pattern boundary" kind="Rule">
          <p className="text-copy-14 text-muted-foreground">
            Pattern pages reuse current apps/web UI or synthetic fixtures. A
            specimen does not authorize changes to an existing product journey.
          </p>
          <p className="text-copy-14 text-muted-foreground">
            The template and registry APIs are not called from this reference.
            Real template data continues to come from the existing catalogue
            flow.
          </p>
        </SpecimenPanel>
      ) : null}
    </div>
  )
}

function PageBody({ id }: { id: ReferencePageId }) {
  switch (id) {
    case "index":
      return <OverviewPage />
    case "foundations":
    case "components":
    case "patterns":
      return <IndexPage id={id} />
    case "foundations.color":
      return <ColorFoundation />
    case "foundations.typography":
      return <TypographyFoundation />
    case "foundations.spacing":
      return <SpacingFoundation />
    case "foundations.surfaces":
      return <SurfacesFoundation />
    case "components.badges":
      return <BadgesSpecimen />
    case "components.controls":
      return <ControlsSpecimen />
    case "components.navigation":
      return <NavigationSpecimenPage />
    case "components.cards":
      return <CardsSpecimen />
    case "patterns.pricing":
      return <PricingPatternSpecimen />
    case "patterns.product-menu":
      return <ProductMenuPatternSpecimen />
    case "patterns.template-catalogue":
      return <TemplateCataloguePatternSpecimen />
    case "patterns.application-type-multiselect":
      return <ApplicationTypeMultiSelectPatternSpecimen />
  }
}

export function ReferencePage({ id }: { id: ReferencePageId }) {
  const page = REFERENCE_PAGES[id]
  const parentId = getParentPageId(id)
  const parent = parentId === id ? null : REFERENCE_PAGES[parentId]

  return (
    <article className="min-w-0 space-y-8">
      {parent ? (
        <nav
          aria-label="Breadcrumb"
          className="text-copy-13 text-muted-foreground"
        >
          <Link
            className="underline-offset-4 hover:text-foreground hover:underline"
            href={REFERENCE_PAGES.index.path}
          >
            Visual design system
          </Link>
          <span aria-hidden="true" className="px-2">
            /
          </span>
          {parent.id !== "index" ? (
            <Link
              className="underline-offset-4 hover:text-foreground hover:underline"
              href={parent.path}
            >
              {parent.title}
            </Link>
          ) : null}
          {parent.id !== "index" ? (
            <span aria-hidden="true" className="px-2">
              /
            </span>
          ) : null}
          <span aria-current="page" className="text-foreground">
            {page.title}
          </span>
        </nav>
      ) : null}
      <header className="space-y-4 border-b border-border pb-7">
        <p className="text-label-13 text-muted-foreground">
          {page.group} · Public web reference
        </p>
        <h1 className="text-heading-40 text-balance">{page.title}</h1>
        <p className="max-w-3xl text-copy-16 text-muted-foreground">
          {page.description}
        </p>
      </header>
      <PageBody id={id} />
    </article>
  )
}
