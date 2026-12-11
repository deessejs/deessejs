type Tech = {
  /** Brand slug that resolves to /public/logos/<slug>.svg. */
  logo: string
  /** Display name shown on the card. */
  name: string
  /** One-line positioning sentence: what the tech gives the user. */
  description: string
  /** Route segment for /stack/<slug>. */
  slug: string
}

export const TECHS: ReadonlyArray<Tech> = [
  {
    logo: "nextdotjs",
    name: "Next.js",
    description: "The default surface for every Pro template, with server components, App Router, and the edge runtime.",
    slug: "nextjs",
  },
  {
    logo: "astro",
    name: "Astro",
    description: "Island architecture for marketing surfaces and docs sites that ship near-zero JS by default.",
    slug: "astro",
  },
  {
    logo: "react",
    name: "React",
    description: "The contract layer is React-typed. Any React-compatible framework consumes the same templates.",
    slug: "react",
  },
  {
    logo: "vuedotjs",
    name: "Vue",
    description: "Supported via the same oRPC procedure types. Bind the same contracts from a Vue front-end.",
    slug: "vue",
  },
  {
    logo: "vercel",
    name: "Vercel",
    description: "Default deploy target. Edge functions, ISR, and preview deployments out of the box.",
    slug: "vercel",
  },
  {
    logo: "cloudflare",
    name: "Cloudflare",
    description: "Workers, R2, Queues, D1. The templates deploy to Cloudflare without code changes.",
    slug: "cloudflare",
  },
  {
    logo: "postgresql",
    name: "Postgres",
    description: "Any wire-compatible host works. The Drizzle schema is the source of truth, ported anywhere.",
    slug: "postgres",
  },
  {
    logo: "stripe",
    name: "Stripe",
    description: "Default billing provider. Subscriptions, usage metering, and webhooks via the Billing contract.",
    slug: "stripe",
  },
]
