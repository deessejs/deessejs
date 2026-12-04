import type { RelatedUseCaseItem } from "@/components/product/use-case/related-use-cases"

/**
 * Stack specific to the AI surface. Same shape as /saas-apps so
 * the brand display stays uniform with the rest of the marketing
 * surface, just with the AI-relevant technologies.
 */
export const STACK = [
  { name: "Next.js", logo: "vercel" },
  { name: "AI SDK", logo: "openai" },
  { name: "OpenAI", logo: "openai" },
  { name: "pgvector", logo: "postgresql" },
  { name: "Drizzle", logo: "drizzle" },
  { name: "Better Auth", logo: "betterauth" },
  { name: "Cloudflare", logo: "cloudflare" },
  { name: "Resend", logo: "resend" },
] as const

export const STEPS = [
  {
    heading: "Define the agent in TypeScript",
    body: "Tools, memory, and routing live in the same source as the rest of your app. The AI SDK reads them and wires the runtime.",
  },
  {
    heading: "Index what the agent should know",
    body: "Docs, KB articles, product data: pgvector indexes them in one query. No second database, no second dashboard.",
  },
  {
    heading: "Ship. Every tool call is on the trace.",
    body: "Tool calls stream into the same observability contract as your HTTP routes. Replay any run from the trace ID.",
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
    slug: "mobile-backend",
    title: "Mobile backend",
    tagline:
      "Auth, sync, and push notifications for native apps, on the same backend.",
  },
] as const satisfies ReadonlyArray<RelatedUseCaseItem>

/**
 * First-party templates the org has built on this surface. They
 * each ship on their own hosted URL once published: today they
 * remain pre-launch. The card grid signals production-ready
 * output without requiring links that don't resolve yet.
 */
export const BUILT_TEMPLATES = [
  {
    slug: "agent-runtime",
    title: "agent-runtime",
    body: "Streaming chat and tool-call loop, against the AI SDK.",
  },
  {
    slug: "kb-search",
    title: "kb-search",
    body: "pgvector-backed RAG over docs, KB articles, product schema.",
  },
  {
    slug: "trace-replay",
    title: "trace-replay",
    body: "Replay any agent run from the OpenTelemetry trace ID.",
  },
  {
    slug: "evals",
    title: "evals",
    body: "Score + rerank, with per-run cost and token budgets.",
  },
] as const
