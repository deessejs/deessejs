import type { Metadata } from "next"
import { notFound } from "next/navigation"
import {
  getPlatformTemplateCatalog,
  getPlatformTemplateDetail,
} from "@/lib/template-catalog-cache"
import { TemplateDetail } from "@/components/templates/template-detail"
import { TemplatesPageCallToAction } from "@/components/templates/templates-page-sections"

type Params = { template_slug: string }
/**
 * Pre-generate one static page per known slug at build time.
 * Falls back to on-demand rendering for slugs not seen at build
 * (Next.js handles ISR transparently for both).
 *
 * Uses the shared public catalog cache for the slug list. If the fetch
 * fails (no network in CI or a temporary backend outage), return an
 * empty array rather than failing
 * the build; missing slugs are generated on demand via ISR.
 */
export const generateStaticParams = async (): Promise<Params[]> => {
  try {
    const result = await getPlatformTemplateCatalog()
    return result.templates.map((t) => ({ template_slug: t.slug }))
  } catch {
    return []
  }
}

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>
}): Promise<Metadata> => {
  const { template_slug } = await params
  try {
    const template = await getPlatformTemplateDetail(template_slug)
    if (!template) return { title: "Template not found" }
    return {
      title: template.name,
      description: template.description,
    }
  } catch {
    // Build-time fallback: when the build worker has no network
    // access to the API, fall back to the existing "Template not
    // found" title so the build still ships. Production runtime
    // always re-throws so the segment's error.tsx renders. Issue #81.
    if (process.env.NEXT_PHASE === "phase-production-build") {
      return { title: "Template not found" }
    }
    throw new Error("Failed to load template metadata")
  }
}

/**
 * Detail page at /templates/[template_slug].
 *
 * Uses the persistent public detail cache with a bounded TTL. Failed
 * upstream requests are not cached. On a runtime error, the request
 * propagates to the segment's `error.tsx`
 * boundary. A fetch error is NOT a 404 — do NOT `notFound()` in the
 * catch. During `next build` we fall back to `notFound()` so the
 * build still ships when the API is unreachable.
 */
const TemplateDetailPage = async ({ params }: { params: Promise<Params> }) => {
  const { template_slug } = await params
  let template
  try {
    template = await getPlatformTemplateDetail(template_slug)
  } catch {
    // Build-time fallback: a failed fetch during prerender becomes
    // a 404 (the slug cannot be confirmed). Production runtime
    // always re-throws so error.tsx renders. Issue #81.
    if (process.env.NEXT_PHASE === "phase-production-build") {
      notFound()
    }
    throw new Error("Failed to load template")
  }
  if (!template) {
    notFound()
  }
  return (
    <>
      {/* Hero region — kept inside the GlobalLayout frame so the
          detail page matches the index visually (border-card + xl:
          diagonal stripes). Breadcrumb + H1 + CTAs layout is
          retained from the original detail design because Install /
          View source make sense next to the title. */}
      <div className="border-b border-border py-16 md:py-20 lg:py-24">
        <TemplateDetail template={template} />
      </div>

      <TemplatesPageCallToAction />
    </>
  )
}

export default TemplateDetailPage
