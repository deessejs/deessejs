export type ReferencePageId =
  | "index"
  | "foundations"
  | "foundations.color"
  | "foundations.typography"
  | "foundations.spacing"
  | "foundations.surfaces"
  | "components"
  | "components.badges"
  | "components.controls"
  | "components.navigation"
  | "components.cards"
  | "patterns"
  | "patterns.pricing"
  | "patterns.product-menu"
  | "patterns.template-catalogue"
  | "patterns.application-type-multiselect"

export type ReferenceGroup =
  | "Overview"
  | "Foundations"
  | "Components"
  | "Patterns"

export type ReferencePage = {
  id: ReferencePageId
  path: string
  group: ReferenceGroup
  title: string
  description: string
}

export const REFERENCE_PAGES: Record<ReferencePageId, ReferencePage> = {
  index: {
    id: "index",
    path: "/design-system",
    group: "Overview",
    title: "Visual design system",
    description:
      "A practical reference for the visual rules, shared UI and web patterns used across DeesseJS.",
  },
  foundations: {
    id: "foundations",
    path: "/design-system/foundations",
    group: "Foundations",
    title: "Foundations",
    description:
      "Start with the shared tokens and layout rules before changing a product surface.",
  },
  "foundations.color": {
    id: "foundations.color",
    path: "/design-system/foundations/color",
    group: "Foundations",
    title: "Color",
    description:
      "Semantic color roles stay consistent while their values change with the active theme.",
  },
  "foundations.typography": {
    id: "foundations.typography",
    path: "/design-system/foundations/typography",
    group: "Foundations",
    title: "Typography",
    description:
      "Use the existing heading, label, copy and button roles to make hierarchy readable.",
  },
  "foundations.spacing": {
    id: "foundations.spacing",
    path: "/design-system/foundations/spacing-and-layout",
    group: "Foundations",
    title: "Spacing and layout",
    description:
      "Use the documented rhythm and inspect the real responsive grid at each supported width.",
  },
  "foundations.surfaces": {
    id: "foundations.surfaces",
    path: "/design-system/foundations/borders-and-surfaces",
    group: "Foundations",
    title: "Borders and surfaces",
    description:
      "Build hierarchy with semantic surfaces and borders, then use elevation with restraint.",
  },
  components: {
    id: "components",
    path: "/design-system/components",
    group: "Components",
    title: "Components",
    description:
      "The examples below use current shared primitives and link to their owning references.",
  },
  "components.badges": {
    id: "components.badges",
    path: "/design-system/components/badges",
    group: "Components",
    title: "Badges",
    description:
      "Badges describe status or identity. Give plan labels enough context to read as a tier.",
  },
  "components.controls": {
    id: "components.controls",
    path: "/design-system/components/controls",
    group: "Components",
    title: "Controls",
    description:
      "Buttons and form controls need clear labels, visible focus, and relevant disabled or invalid states.",
  },
  "components.navigation": {
    id: "components.navigation",
    path: "/design-system/components/navigation",
    group: "Components",
    title: "Navigation",
    description:
      "Navigation keeps group labels, destinations and availability visible across desktop and mobile.",
  },
  "components.cards": {
    id: "components.cards",
    path: "/design-system/components/cards",
    group: "Components",
    title: "Cards",
    description:
      "A card gives its title, supporting details and action a clear reading order.",
  },
  patterns: {
    id: "patterns",
    path: "/design-system/patterns",
    group: "Patterns",
    title: "Patterns",
    description:
      "Use a full-page flow to understand how components, content and responsive states work together.",
  },
  "patterns.pricing": {
    id: "patterns.pricing",
    path: "/design-system/patterns/pricing",
    group: "Patterns",
    title: "Pricing",
    description:
      "The current offer row and comparison stay together so Community, Pro and Enterprise retain their context.",
  },
  "patterns.product-menu": {
    id: "patterns.product-menu",
    path: "/design-system/patterns/product-menu",
    group: "Patterns",
    title: "Product menu",
    description:
      "Group destinations by task, and make upcoming items visibly different from available links.",
  },
  "patterns.template-catalogue": {
    id: "patterns.template-catalogue",
    path: "/design-system/patterns/template-catalogue",
    group: "Patterns",
    title: "Template catalogue",
    description:
      "Keep catalogue grids bounded and let a missing preview remove its media region entirely.",
  },
  "patterns.application-type-multiselect": {
    id: "patterns.application-type-multiselect",
    path: "/design-system/patterns/application-type-multiselect",
    group: "Patterns",
    title: "Application-type multi-select",
    description:
      "A checkbox menu makes multiple choices visible, keyboard-operable and easy to review.",
  },
}

export const REFERENCE_NAV_GROUPS: ReadonlyArray<{
  title: ReferenceGroup
  indexId: ReferencePageId
  pageIds: ReadonlyArray<ReferencePageId>
}> = [
  { title: "Overview", indexId: "index", pageIds: [] },
  {
    title: "Foundations",
    indexId: "foundations",
    pageIds: [
      "foundations.color",
      "foundations.typography",
      "foundations.spacing",
      "foundations.surfaces",
    ],
  },
  {
    title: "Components",
    indexId: "components",
    pageIds: [
      "components.badges",
      "components.controls",
      "components.navigation",
      "components.cards",
    ],
  },
  {
    title: "Patterns",
    indexId: "patterns",
    pageIds: [
      "patterns.pricing",
      "patterns.product-menu",
      "patterns.template-catalogue",
      "patterns.application-type-multiselect",
    ],
  },
]

export function getReferenceMetadata(id: ReferencePageId) {
  const page = REFERENCE_PAGES[id]

  return {
    title: `${page.title} | Visual Design System | DeesseJS`,
    description: page.description,
    alternates: { canonical: page.path },
  }
}

export function getParentPageId(id: ReferencePageId): ReferencePageId {
  if (id.includes(".")) {
    if (id.startsWith("foundations.")) return "foundations"
    if (id.startsWith("components.")) return "components"
    return "patterns"
  }
  return "index"
}
