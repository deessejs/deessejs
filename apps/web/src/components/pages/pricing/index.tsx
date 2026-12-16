/**
 * Pricing page namespace — single import surface for every section on
 * `/pricing`.
 *
 * Mirrors the pattern established by `@/components/pages/homepage`:
 * the route file imports `Pricing` and renders each section as
 * `<Pricing.X />`, becoming a literal table of contents.
 *
 * Sections:
 *   - JsonLd          — FAQPage schema for SEO (mounted early)
 *   - Hero            — proposition centrée
 *   - LicenseTypes    — Community and Pro cards
 *   - TechStack       — "Built with" strip
 *   - Comparison      — Community and Pro comparison
 *   - Personas        — who the offer serves
 *   - EnterpriseReady — custom procurement, support, or security contact path
 *   - FAQ             — grouped offer and billing answers
 *   - FinalCta        — last 2-col block
 *
 */
import { Comparison } from "@/components/pages/pricing/comparison"
import { EnterpriseReady } from "@/components/pages/pricing/enterprise-ready"
import { FAQ } from "@/components/pages/pricing/faq"
import { FinalCta } from "@/components/pages/pricing/final-cta"
import { Hero } from "@/components/pages/pricing/hero"
import { JsonLd } from "@/components/pages/pricing/json-ld"
import { LicenseTypes } from "@/components/pages/pricing/license-types"
import { Personas } from "@/components/pages/pricing/personas"
import { TechStack } from "@/components/pages/pricing/tech-stack"

export const Pricing = {
  JsonLd,
  Hero,
  LicenseTypes,
  TechStack,
  Comparison,
  Personas,
  EnterpriseReady,
  FAQ,
  FinalCta,
} as const

// Named re-exports for consumers that want a single component
// without going through the namespace.
export {
  Comparison,
  EnterpriseReady,
  FAQ,
  FinalCta,
  Hero,
  JsonLd,
  LicenseTypes,
  Personas,
  TechStack,
}
