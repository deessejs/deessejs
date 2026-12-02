import { ENTERPRISE_FAQ } from "@/lib/enterprise/faq"
import { APP_CONFIG } from "@/lib/app-config"

/**
 * ContactPage + FAQPage JSON-LD. The FAQPage mainEntity is
 * derived from `ENTERPRISE_FAQ` so the schema and the visible
 * Accordion never drift apart.
 *
 * Mounted as a `<script type="application/ld+json">` inline in the
 * page tree — Next.js will hoist it into the document head via the
 * streaming renderer.
 */
export function JsonLd() {
  const data = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: "DeesseJS Enterprise",
    description:
      "Senior engineering for mobile applications, SaaS products, APIs, packages, SDKs, and MCP integrations.",
    url: `${APP_CONFIG.url}/enterprise`,
    mainEntity: {
      "@type": "FAQPage",
      mainEntity: ENTERPRISE_FAQ.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  })
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: data }}
    />
  )
}
