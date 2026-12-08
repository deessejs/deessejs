import type { Metadata } from "next"
import { allKbGuides, allKbTopics } from "content-collections"

import { KbCardGrid } from "@/components/knowledge-base/kb-card-grid"
import { GuideList } from "@/components/knowledge-base/guide-list"
import {
  KbGuideCardCompact,
  KbSectionHeading,
  KbTopicCard,
} from "@/components/knowledge-base/kb-index-cards"
import { CatalogPageHeader } from "@/components/pages/catalog-page-header"

export const metadata: Metadata = {
  title: "Knowledge Base",
  description:
    "In-depth guides, tutorials, and explainers for the DeesseJS ecosystem.",
  robots: { index: false, follow: false },
}

/**
 * Knowledge Base index at /knowledge-base.
 *
 * Wrapped in a single bordered card matching the homepage marketing
 * structure (Recipe A). Sections inside the card are separated by
 * `border-b border-border`. The last section has no trailing border.
 */

const TOPICS = [...allKbTopics].sort((a, b) => a.order - b.order)
const GUIDES = [...allKbGuides].sort((a, b) => a.order - b.order)
const FEATURED_GUIDES = GUIDES.slice(0, 6)

// Count guides per topic so the topic card can show "N guides".
const GUIDES_PER_TOPIC = new Map<string, number>()
for (const guide of GUIDES) {
  GUIDES_PER_TOPIC.set(
    guide.topic,
    (GUIDES_PER_TOPIC.get(guide.topic) ?? 0) + 1
  )
}

const ALL_PRODUCTS = Array.from(
  new Set(GUIDES.flatMap((guide) => guide.products))
).sort()

export default function KnowledgeBasePage() {
  return (
    <section>
      <div className="rounded-none border border-border bg-background">
        <CatalogPageHeader
          eyebrow="Knowledge base"
          title="Knowledge Base"
          description="In-depth guides, tutorials, and explainers for the DeesseJS ecosystem."
        />

        <div className="border-b border-border">
          <div className="flex flex-col divide-y border-border">
            <KbSectionHeading eyebrow="Featured" title="Featured Guides" />
            <KbCardGrid>
              {FEATURED_GUIDES.map((guide) => (
                <KbGuideCardCompact key={guide.slug} guide={guide} />
              ))}
            </KbCardGrid>
          </div>
        </div>

        <div id="all-guides" className="border-b border-border py-10 sm:py-2">
          <div className="flex flex-col gap-6">
            <KbSectionHeading eyebrow="Library" title="All Guides" />
            <GuideList
              guides={GUIDES.map((guide) => ({
                slug: guide.slug,
                title: guide.title,
                description: guide.description,
                url: guide.url,
                products: guide.products,
              }))}
              availableTags={ALL_PRODUCTS}
            />
          </div>
        </div>

        <div>
          <div className="flex flex-col">
            <KbSectionHeading eyebrow="Topics" title="Topics" />
            <KbCardGrid>
              {TOPICS.map((topic) => (
                <KbTopicCard
                  key={topic.slug}
                  topic={topic}
                  guidesCount={GUIDES_PER_TOPIC.get(topic.slug) ?? 0}
                />
              ))}
            </KbCardGrid>
          </div>
        </div>
      </div>
    </section>
  )
}
