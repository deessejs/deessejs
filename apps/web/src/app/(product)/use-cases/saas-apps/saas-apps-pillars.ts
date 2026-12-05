import type { UseCaseTab } from "@/components/product/use-case/use-case-tabs"
import type { SaasPillarSlug } from "@/components/product/use-case/saas-snippets"

/**

 * Eight global pillars a buyer reads when they ask "do I get a

 * real SaaS app on day one, or a half-wired scaffold?". Each

 * pillar ships as a tab in a 4+4 mirrored layout, with a real

 * TypeScript snippet peeking out of the column's far corner.

 *

 * The first half ("Customer surface") lists the four pillars a

 * buyer names when they think about a paying customer: Auth,

 * Billing, Admin, Database. The second half ("Behind the

 * curtain") lists the four pillars they name when they think

 * about operations: API, MCP, Jobs, Mail. The two halves

 * read in the order a customer-facing product person cares

 * about first, then the order an on-call engineer cares about.

 */

type PillarEntry = UseCaseTab & { id: SaasPillarSlug }

const PILLAR_ENTRIES: ReadonlyArray<PillarEntry> = [

  {

    id: "auth",

    slug: "auth",

    iconName: "KeyRound",

    title: "Auth",

    description:

      "Better Auth on the same proxy the dashboard talks through. Email + password, magic links, and OAuth providers, all behind one session.",

  },

  {

    id: "billing",

    slug: "billing",

    iconName: "CreditCard",

    title: "Billing",

    description:

      "Stripe subscriptions, plans, proration, and a generated customer portal. Usage metering matches the shape your app code reads.",

  },

  {

    id: "admin",

    slug: "admin",

    iconName: "ShieldCheck",

    title: "Admin",

    description:

      "Operator console on the same RPC the customer surface uses. Impersonate, refund, override plans, with the same audit trail the rest of the app carries.",

  },

  {

    id: "database",

    slug: "database",

    iconName: "Database",

    title: "Database",

    description:

      "Drizzle on Postgres, migrations as a typed registry command. The schema the app code reads is the schema the operator console reads.",

  },

  {

    id: "api",

    slug: "api",

    iconName: "Wrench",

    title: "API",

    description:

      "Hono + oRPC, end-to-end typed. The contract the customer app sends is the contract the public docs publish, with no hand-written translation.",

  },

  {

    id: "mcp",

    slug: "mcp",

    iconName: "Radio",

    title: "MCP",

    description:

      "Typed tools exposed over the same oRPC contract the API uses. The model calls your data the same way your app does, on the same auth and trace.",

  },

  {

    id: "jobs",

    slug: "jobs",

    iconName: "Boxes",

    title: "Jobs",

    description:

      "Queues, retries, and cron on the same registry as the rest of the code. Failed jobs surface in the same dashboard as 5xx; retries are typed.",

  },

  {

    id: "mail",

    slug: "mail",

    iconName: "Mail",

    title: "Mail",

    description:

      "Resend + React Email on the same contract the rest of the app sends through. Welcome, renewals, dunning, and security alerts, all on one queue.",

  },

]

export const PILLARS_GROUP_1: ReadonlyArray<UseCaseTab> = PILLAR_ENTRIES.filter(

  (p) =>

    p.id === "auth" ||

    p.id === "billing" ||

    p.id === "admin" ||

    p.id === "database"

)

export const PILLARS_GROUP_2: ReadonlyArray<UseCaseTab> = PILLAR_ENTRIES.filter(

  (p) => p.id === "api" || p.id === "mcp" || p.id === "jobs" || p.id === "mail"

)
