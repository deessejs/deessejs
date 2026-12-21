import type { RelatedUseCaseItem } from "@/components/product/use-case/related-use-cases"

/**
 * Stack specific to the internal-tools surface. Same shape as
 * the other use-case pages so the brand display stays uniform.
 */
export const STACK = [
  { name: "Next.js", logo: "vercel" },
  { name: "Better Auth", logo: "betterauth" },
  { name: "TanStack", logo: "cloudflare" },
  { name: "shadcn/ui", logo: "shadcnui" },
  { name: "Drizzle", logo: "drizzle" },
  { name: "Postgres", logo: "postgresql" },
  { name: "Turborepo", logo: "vercel" },
  { name: "Resend", logo: "resend" },
] as const

export const STEPS = [
  {
    heading: "Auth behind the same wall",
    body: "Better Auth on the admin subdomain. SSO and roles wired against your existing user table.",
  },
  {
    heading: "Operators see what they should",
    body: "Scoped roles, audit log, and rate limits. The contract that gates your customer app gates your support console too.",
  },
  {
    heading: "No second codebase to maintain",
    body: "The operator console consumes the same Drizzle schema and the same Better Auth sessions as the customer surface. One type system, one deploy.",
  },
] as const

export const RELATED = [
  {
    slug: "saas-apps",
    title: "SaaS apps",
    tagline:
      "Multi-tenant B2B SaaS with auth, billing, and a working dashboard on day one.",
  },
  {
    slug: "open-source",
    title: "Open source",
    tagline:
      "Maintainer-friendly starters, MIT-licensed, versioned through the same registry.",
  },
  {
    slug: "ai-products",
    title: "AI products",
    tagline:
      "RAG, chat, and agents wired against the same contracts your app uses.",
  },
] as const satisfies ReadonlyArray<RelatedUseCaseItem>

export const BUILT_TEMPLATES = [
  {
    slug: "admin-console",
    title: "admin-console",
    body: "KPI roll-ups, user table, bulk actions.",
  },
  {
    slug: "audit-explorer",
    title: "audit-explorer",
    body: "Search and replay every cross-org call.",
  },
  {
    slug: "feature-flags",
    title: "feature-flags",
    body: "Per-org, per-plan flag targeting + history.",
  },
  {
    slug: "support-inbox",
    title: "support-inbox",
    body: "Tickets land in the same DB the customer uses.",
  },
] as const
