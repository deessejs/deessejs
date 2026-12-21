import type { RelatedUseCaseItem } from "@/components/product/use-case/related-use-cases"

/**
 * Standards for the OSS surface: license, public roadmap, public CLI,
 * accepted registry. None of these carry a brand logo, so we render
 * them through <UseCaseStack> (which falls back to a mono-letter chip
 * for unbranded entries) instead of <TechStackGrid> (which expects a
 * /logos/<slug>.svg resolve).
 */
export const STACK = [
  "MIT license",
  "Public roadmap",
  "deessejs CLI",
  "Accepted registry",
  "Conventional commits",
  "CHANGELOG.md",
  "AGENTS.md",
  "CODEOWNERS",
] as const

export const STEPS = [
  {
    heading: "License and changelog, day one",
    body: "MIT license baked into every template. Changelog-driven releases, public roadmap. The boring things that make a project real.",
  },
  {
    heading: "Install with the public CLI",
    body: "Users run deessejs init. They do not need to know your internal toolchain. Updates flow back through the same registry.",
  },
  {
    heading: "Community contributions, same shape",
    body: "Templates ship with the same AGENTS.md and conventions. A contribution from outside your team lands in the same shape as one from inside.",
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
    slug: "internal-tools",
    title: "Internal tools",
    tagline:
      "Operator consoles that work behind SSO, on the same auth and contracts as your customer app.",
  },
  {
    slug: "landing-pages",
    title: "Landing pages",
    tagline:
      "High-converting marketing surfaces, tuned for the B2B SaaS shelf.",
  },
] as const satisfies ReadonlyArray<RelatedUseCaseItem>

/**
 * First-party templates the org has built on this surface. Pre-launch,
 * so href="#" placeholders. Same 4-card / lg:grid-cols-4 grid as the
 * other migrated pages.
 */
export const BUILT_TEMPLATES = [
  {
    slug: "oss-starter",
    title: "oss-starter",
    body: "MIT-licensed starter, branded README + CONTRIBUTING.",
  },
  {
    slug: "changelog-driven",
    title: "changelog-driven",
    body: "Conventional commits → CHANGELOG → GitHub release, automated.",
  },
  {
    slug: "registry-submit",
    title: "registry-submit",
    body: "PR flow to add a new template to the public registry.",
  },
  {
    slug: "versioning-rules",
    title: "versioning-rules",
    body: "Semver + changesets, enforced at the registry level.",
  },
] as const
