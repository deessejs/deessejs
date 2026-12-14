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
import { FAQSection } from "@/components/pages/enterprise/faq-section"
import { FinalCta } from "@/components/pages/enterprise/final-cta"
import { Hero } from "@/components/pages/enterprise/hero"
import { Inquiry } from "@/components/pages/enterprise/inquiry"
import { JsonLd } from "@/components/pages/enterprise/json-ld"
import { Personas } from "@/components/pages/enterprise/personas"
import { ProcessTimeline } from "@/components/pages/enterprise/process-timeline"
import { ProofPoints } from "@/components/pages/enterprise/proof-points"
import { TrustAndCompliance } from "@/components/pages/enterprise/trust-and-compliance"
import { EngagementModels } from "@/components/pages/enterprise/engagement-models"
import { Technology } from "@/components/pages/enterprise/technology"
import { EngineeringStandards } from "@/components/pages/enterprise/engineering-standards"
import { TemplateShowcase } from "@/app/(marketing)/(company)/enterprise/template-showcase"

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
