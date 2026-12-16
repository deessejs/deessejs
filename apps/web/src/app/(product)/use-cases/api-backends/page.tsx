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
import { API_BACKENDS_SNIPPETS } from "@/components/product/use-case/api-backends-snippets"
import { UseCaseBuiltTemplates, UseCaseProcess } from "@/components/product/use-case/use-case-sections"
import { FinalCta } from "@/components/pages/use-cases/final-cta"

import { GROUP_1, GROUP_2 } from "@/app/(product)/use-cases/api-backends/api-backends-tabs"

import { BUILT_TEMPLATES, RELATED, STACK, STEPS } from "@/app/(product)/use-cases/api-backends/api-backends-content"
export const metadata: Metadata = {
  title: "API backends | DeesseJS",
  description:
    "Service-only backends — Hono + oRPC, typed end to end, no frontend overhead.",
}

export default async function ApiBackendsPage() {
  const htmlBySlug: Record<string, { tabName: string; html: string }[]> = {
    "orpc-router": [],
    "drizzle-schema": [],
    "rate-limit": [],
    "audit-log": [],
    "openapi-gen": [],
    "pgmem-test": [],
    "service-token": [],
    "otel-waterfall": [],
  }

  await Promise.all(
    Object.entries(API_BACKENDS_SNIPPETS).flatMap(([slug, snippet]) =>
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
        category="API"
        title="Service-only backends, typed end to end."
        body="Hono + oRPC procedures typed from router to client. Drizzle on Postgres. The four sub-systems a service-only backend needs are wired into the registry before your first commit."
        primaryCta={{
          label: "Use it yourself",
          href: "/templates",
        }}
        secondaryCta={{
          label: "Discuss a project",
          href: "/enterprise",
        }}
      />

      {/* 2. What's in the box — 4 tabs (customer surface). */}
      <Section>
        <SectionHeader
          eyebrow="What's in the box"
          title="The four sub-systems a service-only backend needs."
          subtitle="Eight capabilities grouped by the buyer-side question they answer. Two halves: what the partner integration calls, and what keeps the service running in production."
          bordered={true}
        />
        <UseCaseTabs pillars={GROUP_1} htmlBySlug={htmlBySlug} />
      </Section>

      {/* 3. Behind the curtain — 4 tabs (operational), mirrored. */}
      <Section>
        <SectionHeader
          eyebrow="Behind the curtain"
          title="What keeps an API serviceable."
          subtitle="The four sub-systems an on-call engineer names first. OpenAPI generation, the test harness, service tokens, audit log — all on the same typed contract."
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

      <UseCaseProcess title={'How an API backend ships.'} steps={STEPS} />

      <UseCaseBuiltTemplates templates={BUILT_TEMPLATES} />

      {/* 6. Related */}      {/* 6. Related */}
      <RelatedUseCases items={RELATED} />

      <FinalCta />
    </div>
  )
}
