type SubDomain = {
  slug: string
  url: string
  name: string
  initials: string
  blurb: string
  status: "Shipping" | "In beta" | "Coming soon"
}

export const SUB_DOMAINS: ReadonlyArray<SubDomain> = [
  {
    slug: "errors",
    url: "https://errors.deessejs.com",
    name: "Errors",
    initials: "ERR",
    blurb:
      "Structured error tracking: the missing signal in any agent-driven stack.",
    status: "Shipping",
  },
  {
    slug: "drpc",
    url: "https://drpc.deessejs.com",
    name: "DRPC",
    initials: "DRPC",
    blurb: "Durable RPC primitives for long-running agent workflows.",
    status: "In beta",
  },
  {
    slug: "collections",
    url: "https://collections.deessejs.com",
    name: "Collections",
    initials: "CL",
    blurb:
      "Type-safe data access for the contracts your templates already publish.",
    status: "Shipping",
  },
  {
    slug: "fp",
    url: "https://fp.deessejs.com",
    name: "FP",
    initials: "FP",
    blurb:
      "Functional primitives the SDK leans on. Small, sharp, no runtime cost.",
    status: "Shipping",
  },
  {
    slug: "ui",
    url: "https://ui.deessejs.com",
    name: "UI",
    initials: "UI",
    blurb:
      "Component library on top of shadcn. The DeesseJS look across every surface.",
    status: "Shipping",
  },
  {
    slug: "admin",
    url: "https://admin.deessejs.com",
    name: "Admin",
    initials: "ADM",
    blurb:
      "Operator console for the apps you ship. Auth, billing, audit, all reachable.",
    status: "In beta",
  },
  {
    slug: "cloud",
    url: "https://cloud.deessejs.com",
    name: "Cloud",
    initials: "CL",
    blurb: "Hosted runtime for the templates. Preview, deploy, observe, scale.",
    status: "Coming soon",
  },
  {
    slug: "type-testing",
    url: "https://www.npmjs.com/package/@deessejs/type-testing",
    name: "type-testing",
    initials: "TT",
    blurb:
      "Assertion-style type tests for the SDKs and shared contracts. Positive, negative, and deep inference in one suite.",
    status: "Shipping",
  },
] as const

export const SHARED_VALUES: ReadonlyArray<{ title: string; body: string }> = [
  {
    title: "One contract, every surface",
    body: "Errors, Collections, and FP all speak the same Zod shape. A change in the contract propagates to every consumer on publish, same as the templates.",
  },
  {
    title: "Open source by default",
    body: "Every sub-domain ships MIT when it's stable enough. The brand, the marketplace, and the curated registry stay ours. The source-code ecosystem is shared.",
  },
  {
    title: "Smallest useful version first",
    body: "Each sub-domain enters the ecosystem in alpha, stays in beta until it earns a production install, and only then opens to third-party contributors.",
  },
] as const
