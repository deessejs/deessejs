import type { Metadata } from "next"
import { codeToHtml } from "shiki"
import {
  RelatedUseCases,
} from "@/components/product/use-case/related-use-cases"

import { Section } from "@/components/marketing/section"
import { SectionHeader } from "@/components/marketing/section-header"
import { UseCaseHero } from "@/components/product/use-case/use-case-page"
import { TechStackGrid } from "@/components/marketing/tech-stack-grid"
import { UseCaseTabs } from "@/components/product/use-case/use-case-tabs"
import { AI_PRODUCTS_SNIPPETS } from "@/components/product/use-case/ai-products-snippets"
import { UseCaseBuiltTemplates, UseCaseProcess } from "@/components/product/use-case/use-case-sections"
import { FinalCta } from "@/components/pages/use-cases/final-cta"

import { GROUP_1, GROUP_2 } from "@/app/(product)/use-cases/ai-products/ai-products-tabs"

import { BUILT_TEMPLATES, RELATED, STACK, STEPS } from "@/app/(product)/use-cases/ai-products/ai-products-content"
export const metadata: Metadata = {
  title: "AI products | DeesseJS",
  description:
    "RAG, chat, and agents wired against the same contracts your app uses.",
}

/**
 * Four thematic clusters of capabilities an AI-product buyer reads
 * when they ask 'is this what I need to ship an agent?'. Same
 * shape as /saas-apps: each cluster leads with the question it
 * answers, then exposes 3 rows of selling copy. Plain prose, no
 * marketing fluff.
 */
export default async function AiProductsPage() {
  // Pre-render the eight ai-products pillar snippets server-side via
  // Shiki, identical to the homepage Ecosystem and /cli CliStart
  // pattern, and the saas-apps use case. Strings travel through the
  // Client Component boundary as plain HTML.
  const htmlBySlug: Record<string, { tabName: string; html: string }[]> = {
    "agent-loop": [],
    "typed-tools": [],
    "pgvector-search": [],
    "otel-trace": [],
    "streaming-cancel": [],
    "citation-prompt": [],
    "eval-scoring": [],
    "replay-console": [],
  }

  await Promise.all(
    Object.entries(AI_PRODUCTS_SNIPPETS).flatMap(([slug, snippet]) =>
      snippet.files.map((file) =>
        codeToHtml(file.code, {
          lang: file.lang,
          themes: { light: "github-light", dark: "github-dark" },
          defaultColor: false,
        }).then((html) => {
          htmlBySlug[slug]?.push({ tabName: file.tabName, html })
        })
      )
    )
  )

  return (
    <div className="flex flex-col">
      {/* 1. Hero */}
      <UseCaseHero
        category="AI"
        title="Production agents, wired like the rest of your app."
        body="Streaming chat, typed tools, retrieval over your own data, and traces that survive the agent into the same observability dashboard. The four sub-systems an AI product needs are wired into the registry before your first commit."
        primaryCta={{
          label: "Use it yourself",
          href: "/templates",
        }}
        secondaryCta={{
          label: "Discuss a project",
          href: "/enterprise",
        }}
      />

      {/* 2. What's in the box — 4 tabs (customer surface).
           Same canonical Tabs + peek pattern as the saas-apps
           page; tabs LEFT, Shiki peek RIGHT. */}
      <Section>
        <SectionHeader
          eyebrow="What's in the box"
          title="The four sub-systems every AI product needs."
          subtitle="Eight capabilities grouped by the buyer-side question they answer. Two halves: what the agent does for the user, and what keeps it correct in production."
          bordered={true}
        />
        <UseCaseTabs pillars={GROUP_1} htmlBySlug={htmlBySlug} />
      </Section>

      {/* 3. Behind the curtain — 4 tabs (runtime), mirrored. */}
      <Section>
        <SectionHeader
          eyebrow="Behind the curtain"
          title="What keeps an agent in production."
          subtitle="The four sub-systems an on-call engineer names first. Same contracts, same registry, same auth, just on the other side of the same RPC."
          bordered={true}
        />
        <UseCaseTabs pillars={GROUP_2} htmlBySlug={htmlBySlug} reverse />
      </Section>

      {/* 3. Stack */}
      {/*    Same TechStackGrid + same Section shape as the saas-apps
           page (and the homepage + /pricing page). Header row on top,
           brand wall underneath. The brand tiles rotate on a swap
           animation, so the surface reads as a living tech stack
           rather than a static logo dump. */}
      <Section>
        <div className="flex flex-col divide-y divide-border">
          <div className="px-6 py-6 lg:px-10">
            <p className="text-heading-24 tracking-tighter text-balance [&:not(:first-child)]:mt-0">
              Built with the stack senior engineers ship on.
            </p>
          </div>
          <TechStackGrid techs={STACK} />
        </div>
      </Section>

      <UseCaseProcess title={'How an AI product ships.'} steps={STEPS} />

      <UseCaseBuiltTemplates templates={BUILT_TEMPLATES} />

      {/* 6. Related */}      {/* 6. Related */}
      <RelatedUseCases items={RELATED} />

      <FinalCta />
    </div>
  )
}
