import Link from "next/link"

import { getParentPageId, REFERENCE_PAGES, type ReferencePageId } from "./data"
import { OverviewPage } from "./overview-page"
import { IndexPage } from "./index-page"
import {
  ColorFoundation,
  TypographyFoundation,
} from "./color-typography-foundations"
import {
  SpacingFoundation,
  SurfacesFoundation,
} from "./spacing-surface-foundations"
import { BadgesSpecimen, ControlsSpecimen } from "./badges-controls"
import { CardsSpecimen, NavigationSpecimenPage } from "./navigation-cards"
import {
  PricingPatternSpecimen,
  ProductMenuPatternSpecimen,
} from "./pricing-menu-patterns"
import {
  ApplicationTypeMultiSelectPatternSpecimen,
  TemplateCataloguePatternSpecimen,
} from "./template-multiselect-patterns"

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
