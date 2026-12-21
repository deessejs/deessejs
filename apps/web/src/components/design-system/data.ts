export const COMPONENT_PAGES = [
  ["accordion", "Accordion", "Disclosure rows for related details."],
  ["avatar", "Avatar", "Identity with image and fallback initials."],
  ["badge", "Badge", "Compact labels for status and category."],
  ["breadcrumb", "Breadcrumb", "A compact trail through page hierarchy."],
  ["bubble", "Bubble", "Message surfaces for conversational content."],
  ["button", "Button", "Actions with semantic variants and sizes."],
  ["card", "Card", "Grouped content with a clear title and action."],
  ["carousel", "Carousel", "A keyboard-operable horizontal collection."],
  [
    "code-block",
    "Code block",
    "Copyable code and terminal output with scroll, wrap, and syntax highlighting.",
  ],
  [
    "checkbox",
    "Checkbox",
    "Independent selections with checked and disabled states.",
  ],
  ["collapsible", "Collapsible", "A single disclosure for secondary content."],
  ["command", "Command", "Searchable actions and destinations."],
  [
    "dialog",
    "Dialog",
    "A focused modal interaction with an explicit close action.",
  ],
  [
    "dropdown-menu",
    "Dropdown menu",
    "Grouped actions in a keyboard-operated menu.",
  ],
  ["field", "Field", "Labels, descriptions, validation, and control layout."],
  ["input", "Input", "Text entry with default, invalid, and disabled states."],
  [
    "input-group",
    "Input group",
    "Inputs with supporting inline actions or units.",
  ],
  ["label", "Label", "Visible names for form controls."],
  [
    "message",
    "Message",
    "Structured message rows with alignment and metadata.",
  ],
  [
    "navigation-menu",
    "Navigation menu",
    "Primary navigation with expandable groups.",
  ],
  ["popover", "Popover", "Contextual content anchored to a control."],
  ["select", "Select", "Single-value selection from a menu."],
  ["separator", "Separator", "A quiet divider between related content."],
  ["sheet", "Sheet", "A side panel for focused secondary tasks."],
  ["sidebar", "Sidebar", "Application navigation with grouped destinations."],
  [
    "site-header",
    "Site header",
    "The shared web header and responsive navigation.",
  ],
  ["skeleton", "Skeleton", "A loading shape that preserves content geometry."],
  ["sonner", "Toast", "Transient feedback for a completed action."],
  ["switch", "Switch", "A binary setting with checked and disabled states."],
  ["tabs", "Tabs", "Related views with a clear active selection."],
  [
    "textarea",
    "Textarea",
    "Multi-line text entry with invalid and disabled states.",
  ],
  ["tooltip", "Tooltip", "Brief supporting information on focus and hover."],
  ["typography", "Typography", "Shared heading and copy primitives."],
  [
    "marketing-navigation",
    "Marketing navigation",
    "The current desktop and mobile product menu.",
  ],
  ["table", "Table", "The semantic table pattern used in product comparisons."],
] as const

export type ComponentSlug = (typeof COMPONENT_PAGES)[number][0]
export type ReferencePageId =
  | "index"
  | "foundations"
  | "foundations.color"
  | "foundations.typography"
  | "foundations.spacing"
  | "foundations.surfaces"
  | "components"
  | `components.${ComponentSlug}`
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

export type ReferenceScreen = {
  id: ReferencePageId
  path: string
  group: ReferenceGroup
  title: string
  description: string
}

const componentPages: ReadonlyArray<ReferenceScreen> = COMPONENT_PAGES.map(
  ([slug, title, description]) => ({
    id: `components.${slug}` as const,
    path: `/design-system/components/${slug}`,
    group: "Components",
    title,
    description,
  })
)

const foundationPages: ReadonlyArray<ReferenceScreen> = [
  {
    id: "foundations.color",
    path: "/design-system/foundations/color",
    group: "Foundations",
    title: "Color",
    description:
      "Semantic color roles stay consistent while their values change with the active theme.",
  },
  {
    id: "foundations.typography",
    path: "/design-system/foundations/typography",
    group: "Foundations",
    title: "Typography",
    description:
      "Use the existing heading, label, copy and button roles to make hierarchy readable.",
  },
  {
    id: "foundations.spacing",
    path: "/design-system/foundations/spacing-and-layout",
    group: "Foundations",
    title: "Spacing and layout",
    description:
      "Use the documented rhythm and inspect the real responsive grid at each supported width.",
  },
  {
    id: "foundations.surfaces",
    path: "/design-system/foundations/borders-and-surfaces",
    group: "Foundations",
    title: "Borders and surfaces",
    description:
      "Build hierarchy with semantic surfaces and borders, then use elevation with restraint.",
  },
]

const patternPages: ReadonlyArray<ReferenceScreen> = [
  {
    id: "patterns.pricing",
    path: "/design-system/patterns/pricing",
    group: "Patterns",
    title: "Pricing",
    description:
      "The current offer row and comparison stay together so Community, Pro and Enterprise retain their context.",
  },
  {
    id: "patterns.product-menu",
    path: "/design-system/patterns/product-menu",
    group: "Patterns",
    title: "Product menu",
    description:
      "Group destinations by task, and make upcoming items visibly different from available links.",
  },
  {
    id: "patterns.template-catalogue",
    path: "/design-system/patterns/template-catalogue",
    group: "Patterns",
    title: "Template catalogue",
    description:
      "Keep catalogue grids bounded and let a missing preview remove its media region entirely.",
  },
  {
    id: "patterns.application-type-multiselect",
    path: "/design-system/patterns/application-type-multiselect",
    group: "Patterns",
    title: "Application-type multi-select",
    description:
      "A checkbox menu makes multiple choices visible, keyboard-operable and easy to review.",
  },
]

const indexPages: ReadonlyArray<ReferenceScreen> = [
  {
    id: "index",
    path: "/design-system",
    group: "Overview",
    title: "Visual design system",
    description:
      "A practical reference for the visual rules, shared UI and web patterns used across DeesseJS.",
  },
  {
    id: "foundations",
    path: "/design-system/foundations",
    group: "Foundations",
    title: "Foundations",
    description:
      "Start with the shared tokens and layout rules before changing a product surface.",
  },
  {
    id: "components",
    path: "/design-system/components",
    group: "Components",
    title: "Components",
    description:
      "A catalogue of real shared UI primitives and the existing marketing navigation.",
  },
  {
    id: "patterns",
    path: "/design-system/patterns",
    group: "Patterns",
    title: "Patterns",
    description:
      "Use a full-page flow to understand how components, content and responsive states work together.",
  },
]

export const REFERENCE_PAGES = Object.fromEntries(
  [...indexPages, ...foundationPages, ...componentPages, ...patternPages].map(
    (page) => [page.id, page]
  )
) as Record<ReferencePageId, ReferenceScreen>

export const REFERENCE_NAV_GROUPS = [
  { title: "Overview", indexId: "index", pageIds: [] },
  {
    title: "Foundations",
    indexId: "foundations",
    pageIds: foundationPages.map((page) => page.id),
  },
  {
    title: "Components",
    indexId: "components",
    pageIds: componentPages.map((page) => page.id),
  },
  {
    title: "Patterns",
    indexId: "patterns",
    pageIds: patternPages.map((page) => page.id),
  },
] as const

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
