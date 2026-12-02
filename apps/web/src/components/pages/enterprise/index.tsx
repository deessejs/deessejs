/**
 * Enterprise page namespace — single import surface for every
 * section on `/enterprise`.
 *
 * Mirrors the pattern established by `@/components/pages/homepage`
 * and `@/components/pages/pricing`: the route file imports
 * `Enterprise` and renders each section as `<Enterprise.X />`,
 * becoming a literal table of contents.
 *
 * Sections, top to bottom:
 *   - JsonLd        — ContactPage + FAQPage schema (mounted first)
 *   - Hero          — single-column proposition
 *   - Trust         — 3-cell verifiable claims
 *   - Personas      — engineering leadership / procurement & security
 *   - ProofPoints   — 2x2 capability grid
 *   - Process       — 3-step timeline
 *   - Inquiry       — 2-col intro + sticky form
 *   - FAQ           — accordion (FAQPage mainEntity derived from same data)
 *   - FinalCta      : last 2-col block with an inquiry action
 *
 * No `RelatedLinks` section. The previous version linked to
 * `/pricing` and `/oss`, which created a pricing dissonance with
 * the page's "senior engineer, DPAs, multi-week engagements" promise.
 * The final CTA leads to the project inquiry form.
 *
 * The inquiry form and FAQ accordion are Client Components. The rest
 * of the page stays server rendered.
 */
import { FAQSection } from "./faq-section"
import { FinalCta } from "./final-cta"
import { Hero } from "./hero"
import { Inquiry } from "./inquiry"
import { JsonLd } from "./json-ld"
import { Personas } from "./personas"
import { ProcessTimeline } from "./process-timeline"
import { ProofPoints } from "./proof-points"
import { TrustAndCompliance } from "./trust-and-compliance"
import { EngagementModels } from "./engagement-models"
import { Technology } from "./technology"
import { EngineeringStandards } from "./engineering-standards"
import { TemplateShowcase } from "./template-showcase"

export const Enterprise = {
  JsonLd,
  Hero,
  Trust: TrustAndCompliance,
  EngagementModels,
  Technology,
  TemplateShowcase,
  EngineeringStandards,
  Personas,
  ProofPoints,
  Process: ProcessTimeline,
  Inquiry,
  FAQ: FAQSection,
  FinalCta,
} as const

// Named re-exports for consumers that want a single component
// without going through the namespace.
export {
  FAQSection,
  FinalCta,
  Hero,
  Inquiry,
  JsonLd,
  Personas,
  ProcessTimeline,
  ProofPoints,
  TrustAndCompliance,
  EngagementModels,
  Technology,
  EngineeringStandards,
}
