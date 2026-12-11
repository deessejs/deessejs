import type { RelatedUseCaseItem } from "@/components/product/use-case/related-use-cases"

export const STACK = [
  { name: "Astro", logo: "astro" },
  { name: "Tailwind", logo: "tailwindcss" },
  { name: "shadcn blocks", logo: "shadcnui" },
  { name: "MDX", logo: "shadcnui" },
  { name: "RSS", logo: "shadcnui" },
  { name: "Sitemap", logo: "shadcnui" },
  { name: "Open Graph", logo: "shadcnui" },
  { name: "Analytics", logo: "cloudflare" },
] as const

export const STEPS = [
  {
    heading: "Scaffold the page",
    body: "The landing template ships with the same hero, surface grid, process, and FAQ recipe that ships on the marketing site you're reading.",
  },
  {
    heading: "Drop in your content",
    body: "Replace the placeholder copy with your product, your surfaces, your social proof. The conversion-tested structure stays.",
  },
  {
    heading: "Ship and measure",
    body: "Lighthouse score ships green by default. Static output, no hydration cost on the parts you don't need.",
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
    slug: "internal-tools",
    title: "Internal tools",
    tagline: "Admin dashboards and operator consoles that work behind SSO.",
  },
] as const satisfies ReadonlyArray<RelatedUseCaseItem>

export const BUILT_TEMPLATES = [
  {
    slug: "landing-page",
    title: "landing-page",
    body: "Marketing-ready hero, surfaces, FAQ, two-door CTA.",
  },
  {
    slug: "pricing-template",
    title: "pricing-template",
    body: "Tier matrix + plan comparison + signup CTA.",
  },
  {
    slug: "blog-template",
    title: "blog-template",
    body: "MDX + taxonomy + author pages, ready to ship.",
  },
  {
    slug: "changelog",
    title: "changelog",
    body: "Tagged entries + author credits + RSS feed.",
  },
] as const
