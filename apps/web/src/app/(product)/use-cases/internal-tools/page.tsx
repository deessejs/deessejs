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
import { INTERNAL_TOOLS_SNIPPETS } from "@/components/product/use-case/internal-tools-snippets"
import { UseCaseBuiltTemplates, UseCaseProcess } from "@/components/product/use-case/use-case-sections"
import { FinalCta } from "@/components/pages/use-cases/final-cta"

import { GROUP_1, GROUP_2 } from "@/app/(product)/use-cases/internal-tools/internal-tools-tabs"

import { BUILT_TEMPLATES, RELATED, STACK, STEPS } from "@/app/(product)/use-cases/internal-tools/internal-tools-content"
export const metadata: Metadata = {
  title: "Internal tools | DeesseJS",
  description: "Admin dashboards and operator consoles that work behind SSO.",
}

export default async function InternalToolsPage() {
  const htmlBySlug: Record<string, { tabName: string; html: string }[]> = {
    "better-auth-rbac": [],
    "admin-table": [],
    "ticket-in-context": [],
    "feature-flag": [],
    impersonate: [],
    "audit-replay": [],
    "csat-tracker": [],
    "scheduled-job": [],
  }

  await Promise.all(
    Object.entries(INTERNAL_TOOLS_SNIPPETS).flatMap(([slug, snippet]) =>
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
        category="Internal"
        title="Operator consoles behind SSO, on the same contracts."
        body="Admin panels, support inboxes, audit tools. Same Better Auth, same RBAC, same audit trail as the customer-facing app. The four sub-systems an internal tool needs are wired into the registry before your first commit."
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
          title="The four sub-systems every internal tool needs."
          subtitle="Eight capabilities grouped by the buyer-side question they answer. Two halves: what the operator sees, and what keeps the support team accountable."
          bordered={true}
        />
        <UseCaseTabs pillars={GROUP_1} htmlBySlug={htmlBySlug} />
      </Section>

      {/* 3. Behind the curtain — 4 tabs (governance), mirrored. */}
      <Section>
        <SectionHeader
          eyebrow="Behind the curtain"
          title="What keeps an internal tool safe."
          subtitle="The four sub-systems an audit reviewer names first. Impersonation, audit replay, CSAT, scheduled jobs — all on the same typed contract as the customer surface."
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

      <UseCaseProcess title={'How an internal tool ships.'} steps={STEPS} />

      <UseCaseBuiltTemplates templates={BUILT_TEMPLATES} />

      {/* 6. Related */}      {/* 6. Related */}
      <RelatedUseCases items={RELATED} />

      <FinalCta />
    </div>
  )
}
