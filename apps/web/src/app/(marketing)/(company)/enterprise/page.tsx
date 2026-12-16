import type { Metadata } from "next"

import { Enterprise } from "@/app/(marketing)/(company)/enterprise/enterprise"
import { ProjectInquiryForm } from "@/components/pages/project-inquiry-form"
import { submitProjectInquiry } from "@/app/(marketing)/actions"
import { getPlatformTemplateCatalog } from "@/lib/template-catalog-cache"
import type { CatalogTemplate } from "@/lib/templates/catalog"

const FEATURED_TEMPLATE_SLUGS = [
  "saas-starter",
  "electron-starter",
  "docs-starter",
  "eve-starter",
]

async function getFeaturedTemplates(): Promise<CatalogTemplate[]> {
  try {
    const result = await getPlatformTemplateCatalog()
    const templates = result.templates ?? []
    const featured = FEATURED_TEMPLATE_SLUGS.flatMap((slug) => {
      const match = templates.find((template) => template.slug === slug)
      return match ? [match] : []
    })
    return [
      ...featured,
      ...templates.filter(
        (template) =>
          !FEATURED_TEMPLATE_SLUGS.includes(template.slug) &&
          !featured.some((item) => item.slug === template.slug)
      ),
    ].slice(0, 4)
  } catch (error) {
    if (process.env.NEXT_PHASE === "phase-production-build") return []
    throw error
  }
}

const title = "Enterprise software engineering | DeesseJS"
const description =
  "Build mobile applications, SaaS products, APIs, packages, SDKs, and MCP integrations with senior DeesseJS engineers."

export const metadata: Metadata = {
  title,
  description,
  robots: { index: true, follow: true },
  alternates: { canonical: "/enterprise" },
  openGraph: { type: "website", url: "/enterprise", title, description },
  twitter: { card: "summary_large_image", title, description },
}

export default async function Page() {
  const templates = await getFeaturedTemplates()

  return (
    <>
      <Enterprise.JsonLd />
      <Enterprise.Hero
        inquiryForm={
          <ProjectInquiryForm
            idPrefix="enterprise-project-inquiry"
            onSubmit={submitProjectInquiry}
          />
        }
      />
      <Enterprise.Technology />
      <Enterprise.TemplateShowcase templates={templates} />
    </>
  )
}
