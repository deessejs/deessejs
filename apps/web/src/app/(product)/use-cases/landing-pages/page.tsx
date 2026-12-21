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
import { LANDING_PAGES_SNIPPETS } from "@/components/product/use-case/landing-pages-snippets"
import { UseCaseBuiltTemplates, UseCaseProcess } from "@/components/product/use-case/use-case-sections"
import { FinalCta } from "@/components/pages/use-cases/final-cta"

import { GROUP_1, GROUP_2 } from "@/app/(product)/use-cases/landing-pages/landing-pages-tabs"

import { BUILT_TEMPLATES, RELATED, STACK, STEPS } from "@/app/(product)/use-cases/landing-pages/landing-pages-content"
export const metadata: Metadata = {
  title: "Landing pages | DeesseJS",
  description:
    "High-converting marketing surfaces, tuned for the B2B SaaS shelf.",
}

export default async function LandingPagesPage() {
  const htmlBySlug: Record<string, { tabName: string; html: string }[]> = {
    "hero-block": [],
    "surface-grid": [],
    "authority-block": [],
    "process-cta": [],
    "headline-spec": [],
    "tabbed-explorer": [],
    "kb-link": [],
    "numbered-steps": [],
  }

  await Promise.all(
    Object.entries(LANDING_PAGES_SNIPPETS).flatMap(([slug, snippet]) =>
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
        category="Marketing"
        title="A landing page that earns the click."
        body="Marketing surfaces that match the production code: same primitives, same tokens, no drift between Figma and prod. The four structural blocks a B2B landing page needs are wired into the template before your first commit."
        primaryCta={{
          label: "Use it yourself",
          href: "/templates",
        }}
        secondaryCta={{
          label: "Discuss a project",
          href: "/enterprise",
        }}
      />

      {/* 2. What's in the box — 4 tabs (structural blocks). */}
      <Section>
        <SectionHeader
          eyebrow="What's in the box"
          title="The four structural blocks every landing page needs."
          subtitle="The same blocks the marketing site you are reading ships with. Add or remove as your story needs."
          bordered={true}
        />
        <UseCaseTabs pillars={GROUP_1} htmlBySlug={htmlBySlug} />
      </Section>

      {/* 3. Behind the curtain — 4 tabs (primitives), mirrored. */}
      <Section>
        <SectionHeader
          eyebrow="Behind the curtain"
          title="What keeps a landing page converting."
          subtitle="The four primitives the template ships with. Headline spec, tabbed explorer, KB link, numbered steps — all the building blocks a buyer can drop into their own page."
          bordered={true}
        />
        <UseCaseTabs pillars={GROUP_2} htmlBySlug={htmlBySlug} reverse />
      </Section>

      {/* 4. Stack */}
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

      <UseCaseProcess title={'How a landing page ships.'} steps={STEPS} />

      <UseCaseBuiltTemplates templates={BUILT_TEMPLATES} />

      {/* 6. Related */}      {/* 7. Related */}
      <RelatedUseCases items={RELATED} />

      <FinalCta />
    </div>
  )
}
