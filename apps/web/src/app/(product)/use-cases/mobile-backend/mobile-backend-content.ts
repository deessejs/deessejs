import type { RelatedUseCaseItem } from "@/components/product/use-case/related-use-cases"

/**
 * Stack specific to the mobile surface. Same TechStackGrid shape as the
 * other 4 migrated use-case pages so the brand display stays uniform.
 */
export const STACK = [
  { name: "Hono", logo: "cloudflare" },
  { name: "Better Auth", logo: "betterauth" },
  { name: "Drizzle", logo: "drizzle" },
  { name: "Expo", logo: "expo" },
  { name: "Resend", logo: "resend" },
  { name: "Postgres", logo: "postgresql" },
  { name: "OpenTelemetry", logo: "cloudflare" },
  { name: "Cloudflare", logo: "cloudflare" },
] as const

export const STEPS = [
  {
    heading: "Same auth, same contracts",
    body: "Better Auth issues session tokens your native client validates against the same public keys. No separate identity store.",
  },
  {
    heading: "Wire sync to your existing schema",
    body: "Drizzle models the offline cache shape on the client and the source of truth on the server. No glue code.",
  },
  {
    heading: "Push and analytics, wired",
    body: "Observability traces from the mobile client land in the same dashboard as your web traces. Push notifications route through your existing queue.",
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
 * First-party templates the org has built on this surface. Pre-launch,
 * so href="#" placeholders. Same 4-card / lg:grid-cols-4 grid as the
 * other migrated pages.
 */
export const BUILT_TEMPLATES = [
  {
    slug: "expo-starter",
    title: "expo-starter",
    body: "Expo app wired against Hono and Better Auth.",
  },
  {
    slug: "offline-cache",
    title: "offline-cache",
    body: "Drizzle-backed offline queue with conflict resolution.",
  },
  {
    slug: "push-relay",
    title: "push-relay",
    body: "Expo push + Resend, routed through your existing queue.",
  },
  {
    slug: "device-traces",
    title: "device-traces",
    body: "OpenTelemetry spans from the client into the same backend.",
  },
] as const
