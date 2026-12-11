import { allKbGuides, allKbTopics } from "content-collections"

import { ORG_ID } from "@/lib/seo/organization"

type Guide = (typeof allKbGuides)[number]
type Topic = (typeof allKbTopics)[number]

export function KbGuideStructuredData({
  guide,
  topic,
}: {
  guide: Guide
  topic: Topic
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "TechArticle",
            headline: guide.title,
            description: guide.description,
            inLanguage: "en",
            keywords: guide.products,
            mainEntityOfPage: { "@type": "WebPage", "@id": guide.url },
            url: guide.url,
            publisher: { "@id": ORG_ID },
            author: {
              "@type": "Organization",
              name: "DeesseJS",
              "@id": ORG_ID,
            },
            about: {
              "@type": "DefinedTerm",
              name: topic.title,
              url: `/knowledge-base/topics/${topic.slug}`,
            },
            ...(guide.products.length > 0
              ? {
                  dependencies: guide.products.map((product) => ({
                    "@type": "Service",
                    name: product,
                  })),
                }
              : {}),
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "/" },
              {
                "@type": "ListItem",
                position: 2,
                name: "Knowledge Base",
                item: "/knowledge-base",
              },
              {
                "@type": "ListItem",
                position: 3,
                name: topic.title,
                item: `/knowledge-base/topics/${topic.slug}`,
              },
              {
                "@type": "ListItem",
                position: 4,
                name: guide.title,
                item: guide.url,
              },
            ],
          }),
        }}
      />
    </>
  )
}
