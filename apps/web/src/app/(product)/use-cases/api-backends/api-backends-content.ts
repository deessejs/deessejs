import type { RelatedUseCaseItem } from "@/components/product/use-case/related-use-cases"

/**
 * Stack specific to the API surface. Same shape as the other
 * use-case pages so the brand display stays uniform.
 */
export const STACK = [
  { name: "Hono", logo: "cloudflare" },
  { name: "oRPC", logo: "cloudflare" },
  { name: "Drizzle", logo: "drizzle" },
  { name: "Postgres", logo: "postgresql" },
  { name: "Better Auth", logo: "betterauth" },
  { name: "Cloudflare", logo: "cloudflare" },
  { name: "Turborepo", logo: "vercel" },
  { name: "Resend", logo: "resend" },
] as const

export const STEPS = [
  {
    heading: "Define the contract",
    body: "The router is the schema. Clients import the type, the server enforces it. No hand-written request/response DTOs.",
  },
  {
    heading: "Wire the storage layer",
    body: "Drizzle on Postgres by default. Swap providers without rewriting the API surface: the schema stays the same.",
  },
  {
    heading: "Publish and iterate",
    body: "OpenAPI is generated from the router. Clients consume the contract, not the implementation. Versioned deployments sit alongside the code.",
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
    slug: "mobile-backend",
    title: "Mobile backend",
    tagline:
      "Auth, sync, and push notifications for native apps, on the same backend.",
  },
  {
    slug: "ai-products",
    title: "AI products",
    tagline:
      "RAG, chat, and agents wired against the same contracts your app uses.",
  },
] as const satisfies ReadonlyArray<RelatedUseCaseItem>

/**
 * First-party template cards the org has built on this surface.
 * The card grid signals production output without requiring
 * links that don't resolve yet.
 */
export const BUILT_TEMPLATES = [
  {
    slug: "rpc-server",
    title: "rpc-server",
    body: "Hono + oRPC service with Drizzle on Postgres.",
  },
  {
    slug: "edge-handler",
    title: "edge-handler",
    body: "Cloudflare worker behind the same typed contract.",
  },
  {
    slug: "webhook-receiver",
    title: "webhook-receiver",
    body: "Signed, retried, typed webhook ingestion.",
  },
  {
    slug: "service-to-service",
    title: "service-to-service",
    body: "Internal RPC with token rotation and audit trail.",
  },
] as const
