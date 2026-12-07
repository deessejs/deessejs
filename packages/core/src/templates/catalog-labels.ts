/**
 * Canonical human-label maps for the templates registry.
 *
 * Single source of truth for the display labels on the category and
 * framework axes. The web catalogue and app forms import these maps so
 * the persisted template catalog and its filters use the same labels.
 *
 * This module has no runtime imports, so client components can use it
 * without pulling server dependencies into their bundles.
 *
 * Adding a new category or framework:
 *   1. Add the slug as a key below.
 *   2. Reference the slug from at least one entry in
 *      the persisted template catalog (`category` for categories, `labels` for frameworks).
 *   3. The two axes differ in when a key becomes visible. A category
 *      appears in the Type filter as soon as the key exists, counting
 *      the templates that carry it, so a key no template uses sits at
 *      zero. A framework stays hidden until a template carries its
 *      label.
 *
 * Unit tests pin the public category keys and the deployed image names.
 */
export const CATEGORY_SLUGS = [
  "saas",
  "ai",
  "landing",
  "desktop",
  "docs",
  "marketing",
  "content",
  "library",
  "ai-agent",
] as const
export type CategorySlug = (typeof CATEGORY_SLUGS)[number]

export const FRAMEWORK_SLUGS = [
  "nextjs",
  "astro",
  "tailwind",
  "shadcn",
  "drizzle",
  "postgres",
  "stripe",
  "tanstack-table",
  "openai",
  "react-hook-form",
] as const
export type FrameworkSlug = (typeof FRAMEWORK_SLUGS)[number]

/**
 * Categories: coarse surface grouping used by the registry index page
 * to filter templates (e.g. "SaaS starters", "AI", "Landing pages").
 *
 * The key is the slug written into a template's `category`. The value
 * is the human-readable label rendered in the sidebar and metadata.
 *
 * `ai` and `landing` are keys no template currently uses. They are kept
 * because they are the public slugs of the type filters, and removing
 * them would change what the sidebar renders for no other reason.
 */
export const CATEGORY_LABELS = {
  saas: "SaaS starters",
  ai: "AI",
  landing: "Landing pages",
  desktop: "Desktop apps",
  docs: "Documentation",
  marketing: "Marketing",
  content: "Content",
  library: "Libraries",
  "ai-agent": "AI agents",
} as const satisfies Record<CategorySlug, string>

/**
 * Frameworks: technical labels surfaced in the registry sidebar as
 * filter chips. The key is the slug that appears in a template's `labels`.
 *
 * Themes like "auth" or "marketing" intentionally stay out of this map
 * Those are not frameworks. Adding one requires a slug reference in
 * the persisted template catalog and a label here.
 */
export const FRAMEWORK_LABELS = {
  nextjs: "Next.js",
  astro: "Astro",
  tailwind: "Tailwind CSS",
  shadcn: "shadcn/ui",
  drizzle: "Drizzle",
  postgres: "Postgres",
  stripe: "Stripe",
  "tanstack-table": "TanStack Table",
  openai: "OpenAI",
  "react-hook-form": "React Hook Form",
} as const satisfies Record<FrameworkSlug, string>
