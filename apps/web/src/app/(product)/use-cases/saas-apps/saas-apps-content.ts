import type { RelatedUseCaseItem } from "@/components/product/use-case/related-use-cases"

/**
 * Stack specific to the SaaS surface. Same eight brands the
 * homepage and /pricing page ship on, so the brand wall reads
 * the same way across every surface. Re-rendered through
 * <TechStackGrid> (the same component the homepage + pricing
 * page use) so every brand display on the site stays in lockstep.
 */
export const STACK = [
  { name: "Next.js", logo: "vercel" },
  { name: "Better Auth", logo: "betterauth" },
  { name: "Drizzle", logo: "drizzle" },
  { name: "Postgres", logo: "postgresql" },
  { name: "Stripe", logo: "stripe" },
  { name: "Cloudflare", logo: "cloudflare" },
  { name: "Resend", logo: "resend" },
  { name: "OpenAI", logo: "openai" },
] as const

export const STEPS = [
  {
    heading: "Scaffold the stack",
    body: "Run the CLI. The contracts are wired before the first file is generated. Multi-tenant boundaries, rate limiting, and transactional email come preconfigured.",
  },
  {
    heading: "Wire your domain",
    body: "Replace the placeholder with the product. The eight pillars stay stable, so the surface you ship to customers is the only thing that changes.",
  },
  {
    heading: "Ship to your first customer",
    body: "Auth, billing, jobs, and observability are already in place. Your time goes into the part of the product that customers actually see.",
  },
] as const

export const RELATED = [
  {
    slug: "internal-tools",
    title: "Internal tools",
    tagline:
      "Operator consoles that work behind SSO, on the same auth and contracts as your customer app.",
  },
  {
    slug: "api-backends",
    title: "API backends",
    tagline:
      "Service-only backends with type-safe RPC and zero frontend overhead.",
  },
  {
    slug: "ai-products",
    title: "AI products",
    tagline:
      "RAG, chat, and agents wired against the same contracts your app uses.",
  },
] as const satisfies ReadonlyArray<RelatedUseCaseItem>

/**
 * First-party templates the org has built on this surface. They
 * each ship on their own hosted URL once published -- today they
 * remain pre-launch. The card grid signals production-ready
 * output without requiring links that don't resolve yet.
 */
export const BUILT_TEMPLATES = [
  {
    slug: "saas-starter",
    title: "saas-starter",
    body: "B2B SaaS scaffold with orgs, billing, dashboard.",
  },
  {
    slug: "ops-console",
    title: "ops-console",
    body: "Operator console wired on the same Better Auth and Drizzle schema.",
  },
  {
    slug: "billing-portal",
    title: "billing-portal",
    body: "Stripe customer portal preconfigured for usage metering.",
  },
  {
    slug: "team-onboarding",
    title: "team-onboarding",
    body: "Workspace invite flow with email verify and role assignment.",
  },
] as const
