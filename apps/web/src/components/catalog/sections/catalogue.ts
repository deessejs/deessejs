/**
 * Section catalogue for /sections/[category]/[section].
 *
 * V1 hand-maintained list of 22 marketing sections distributed over
 * the eight categories in `section-categories.ts`. Each section
 * declares its `category` (validated by the leaf route) and a
 * `layout` discriminator used in the V1 dummy leaf placeholder.
 *
 * V2 will auto-generate this list by scanning
 * `apps/web/src/app/(marketing)/_components/*.tsx` (the section
 * composites already used in the marketing pages) and the inline
 * sections of the marketing route pages. V1 ships the catalogue
 * shape so V2 only has to swap the data source.
 */

import type { SectionCategoryId } from "@/components/catalog/sections/categories"

export type SectionLayout = "split" | "stacked" | "bento" | "centered"

export type CatalogueSection = {
  /** URL slug. Unique within the catalogue. */
  slug: string
  /** Display name. */
  name: string
  /** Short one-line description, used in cards. */
  description: string
  /** Category the section belongs to. Validated against the route param. */
  category: SectionCategoryId
  /** V1 dummy visual discriminator (rendered in the leaf placeholder). */
  layout: SectionLayout
  /** Price tier. V1 ships all sections as "free" — full pricing strategy
   *  comes when the sections registry moves out of dummy. */
  tier: "free" | "pro"
}

export const SECTION_CATALOGUE: ReadonlyArray<CatalogueSection> = [
  // Hero
  {
    slug: "hero-centered",
    name: "Hero — centered",
    description:
      "Centered headline, lead, and a single CTA. The default landing surface.",
    category: "hero",
    layout: "centered",
    tier: "free",
  },
  {
    slug: "hero-split-image",
    name: "Hero — split with image",
    description:
      "Two-column hero: copy on the left, image or screenshot on the right.",
    category: "hero",
    layout: "split",
    tier: "free",
  },
  {
    slug: "hero-with-mockup",
    name: "Hero — with mockup",
    description:
      "Headline above an embedded product mockup. The surface that anchors product demos.",
    category: "hero",
    layout: "stacked",
    tier: "free",
  },
  {
    slug: "hero-with-cta-banner",
    name: "Hero — with announcement banner",
    description:
      "Centered hero with an inline announcement chip above the headline.",
    category: "hero",
    layout: "centered",
    tier: "free",
  },

  // CTA
  {
    slug: "cta-banner",
    name: "CTA — banner",
    description:
      "Slim banner strip between sections. Single sentence plus one button.",
    category: "cta",
    layout: "centered",
    tier: "free",
  },
  {
    slug: "cta-final",
    name: "CTA — final",
    description:
      "Full-bleed closer at the bottom of the page. Last chance to convert.",
    category: "cta",
    layout: "centered",
    tier: "free",
  },
  {
    slug: "cta-repeating",
    name: "CTA — repeating",
    description:
      "Three-column variant with install / ship / manifesto as parallel affordances.",
    category: "cta",
    layout: "split",
    tier: "free",
  },

  // Feature
  {
    slug: "feature-bento",
    name: "Feature — bento grid",
    description: "Asymmetric bento grid for an uneven catalog of features.",
    category: "feature",
    layout: "bento",
    tier: "free",
  },
  {
    slug: "feature-list",
    name: "Feature — vertical list",
    description: "Vertical list of features with icons. Long-form density.",
    category: "feature",
    layout: "stacked",
    tier: "free",
  },
  {
    slug: "feature-comparison",
    name: "Feature — comparison",
    description:
      "Side-by-side comparison of two or three options. For buyers who triage.",
    category: "feature",
    layout: "split",
    tier: "free",
  },

  // Pricing
  {
    slug: "pricing-three-layer",
    name: "Pricing — three layers",
    description: "Three-card pricing tiers with one primary CTA per card.",
    category: "pricing",
    layout: "stacked",
    tier: "free",
  },
  {
    slug: "pricing-comparison-table",
    name: "Pricing — comparison table",
    description: "Attribute-by-attribute comparison across the three layers.",
    category: "pricing",
    layout: "stacked",
    tier: "free",
  },
  {
    slug: "pricing-faq",
    name: "Pricing — combined with FAQ",
    description:
      "Pricing cards stacked above the pricing FAQ. The complete buy decision on one page.",
    category: "pricing",
    layout: "stacked",
    tier: "free",
  },

  // Testimonial
  {
    slug: "testimonial-pair",
    name: "Testimonial — pair",
    description:
      "Two quotes side by side, each with avatar, name, role, company.",
    category: "testimonial",
    layout: "split",
    tier: "free",
  },
  {
    slug: "testimonial-wall",
    name: "Testimonial — wall",
    description: "A wall of customer quotes. For social proof at scale.",
    category: "testimonial",
    layout: "bento",
    tier: "free",
  },

  // Stats
  {
    slug: "stats-four-cells",
    name: "Stats — four cells",
    description:
      "Four large numbers in a row. Mix of internal KPIs and tier-1 third-party metrics.",
    category: "stats",
    layout: "split",
    tier: "free",
  },
  {
    slug: "stats-tier",
    name: "Stats — tier breakdown",
    description:
      "Stats grouped by tier (free / pro / enterprise) with per-tier counts.",
    category: "stats",
    layout: "stacked",
    tier: "free",
  },

  // FAQ
  {
    slug: "faq-accordion",
    name: "FAQ — accordion",
    description: "Vertical accordion of questions. The default FAQ surface.",
    category: "faq",
    layout: "stacked",
    tier: "free",
  },
  {
    slug: "faq-split",
    name: "FAQ — split layout",
    description:
      "Heading and lead on the left, accordion on the right. For FAQs that need more than a sentence.",
    category: "faq",
    layout: "split",
    tier: "free",
  },

  // Footer
  {
    slug: "footer-column-rich",
    name: "Footer — column rich",
    description:
      "Multi-column footer with link groups, legal, status badge, social.",
    category: "footer",
    layout: "stacked",
    tier: "free",
  },
  {
    slug: "footer-minimal",
    name: "Footer — minimal",
    description:
      "Single-row footer with brand, legal links, and a CTA. For single-page sites.",
    category: "footer",
    layout: "centered",
    tier: "free",
  },
]

/**
 * Look up a section by slug. Returns undefined if the slug is not
 * in the catalogue. The caller is responsible for verifying the
 * category match.
 */
export function getSection(slug: string): CatalogueSection | undefined {
  return SECTION_CATALOGUE.find((section) => section.slug === slug)
}

/**
 * Generate every `(category, section)` pair that should be
 * pre-rendered by the leaf route.
 */
export function getAllSectionParams(): Array<{
  category: string
  section: string
}> {
  return SECTION_CATALOGUE.map((section) => ({
    category: section.category,
    section: section.slug,
  }))
}
