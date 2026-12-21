import {
  AlertTriangle,
  ListTree,
  Radio,
  Sigma,
  type LucideIcon,
} from "lucide-react"

import type { EcosystemSlug } from "@/components/marketing/ecosystem-snippets"

export type EcosystemTab = {
  slug: EcosystemSlug
  name: string
  description: string
  href: string
  icon: LucideIcon
  comingSoon?: boolean
}

export const ECOSYSTEM_TABS: ReadonlyArray<EcosystemTab> = [
  {
    slug: "errors",
    name: "Errors",
    description:
      "Structured error tracking with full TypeScript context. Stack traces, breadcrumbs, and source maps wired into the same contracts your templates use.",
    href: "https://errors.deessejs.com",
    icon: AlertTriangle,
  },
  {
    slug: "fp",
    name: "FP",
    description:
      "Functional primitives for TypeScript. Pipes, options, results, and tasks, designed to keep the contracts readable under load.",
    href: "https://fp.deessejs.com",
    icon: Sigma,
  },
  {
    slug: "drpc",
    name: "DRPC",
    description:
      "Durable RPC for agent workflows. Long-running calls that survive restarts, with retries and replay built in.",
    href: "https://drpc.deessejs.com",
    icon: Radio,
    comingSoon: true,
  },
  {
    slug: "collections",
    name: "Collections",
    description:
      "Type-safe data access with end-to-end inference. The schema is the source of truth, from the database to the client component.",
    href: "https://collections.deessejs.com",
    icon: ListTree,
    comingSoon: true,
  },
]
