import type { Metadata } from "next"
import { codeToHtml } from "shiki"
import {
  RelatedUseCases,
} from "@/components/product/use-case/related-use-cases"

import { Section } from "@/components/marketing/section"
import { SectionHeader } from "@/components/marketing/section-header"
import { UseCaseHero } from "@/components/product/use-case/use-case-page"
import { UseCaseStack } from "@/components/product/use-case/use-case-stack"
import { UseCaseTabs } from "@/components/product/use-case/use-case-tabs"
import { OPEN_SOURCE_SNIPPETS } from "@/components/product/use-case/open-source-snippets"
import { UseCaseBuiltTemplates, UseCaseProcess } from "@/components/product/use-case/use-case-sections"
import { FinalCta } from "@/components/pages/use-cases/final-cta"

import { GROUP_1, GROUP_2 } from "@/app/(product)/use-cases/open-source/open-source-tabs"

import { BUILT_TEMPLATES, RELATED, STACK, STEPS } from "@/app/(product)/use-cases/open-source/open-source-content"
export const metadata: Metadata = {
  title: "Open source | DeesseJS",
  description:
    "Maintainer-friendly starters, MIT-licensed, versioned through the same registry.",
}

export default async function OpenSourcePage() {
  const htmlBySlug: Record<string, { tabName: string; html: string }[]> = {
    "conventional-commits": [],
    "deessejs-init": [],
    "agents-md": [],
    "changeset-release": [],
    "license-check": [],
    "deessejs-update": [],
    "codeowners-route": [],
    "semver-bump": [],
  }

  await Promise.all(
    Object.entries(OPEN_SOURCE_SNIPPETS).flatMap(([slug, snippet]) =>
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
        category="Open source"
        title="Maintainer-friendly starters, versioned through the registry."
        body="MIT-licensed starters for OSS maintainers. Pin a version, ship your app, never touch the registry again unless you want to."
        primaryCta={{
          label: "Use it yourself",
          href: "/templates",
        }}
        secondaryCta={{
          label: "Discuss a project",
          href: "/enterprise",
        }}
      />

      {/* 2. What's in the box — 4 tabs (maintainer surface). */}
      <Section>
        <SectionHeader
          eyebrow="What's in the box"
          title="The four sub-systems every OSS project needs."
          subtitle="Eight capabilities grouped by the maintainer-side question they answer. Two halves: what ships from day one, and what keeps the project alive for years."
          bordered={true}
        />
        <UseCaseTabs pillars={GROUP_1} htmlBySlug={htmlBySlug} />
      </Section>

      {/* 3. Behind the curtain — 4 tabs (release ops), mirrored. */}
      <Section>
        <SectionHeader
          eyebrow="Behind the curtain"
          title="What keeps an OSS project maintained."
          subtitle="The four sub-systems a maintainer names first. License check, deessejs update, CODEOWNERS routing, semver bump — all on the same registry."
          bordered={true}
        />
        <UseCaseTabs pillars={GROUP_2} htmlBySlug={htmlBySlug} reverse />
      </Section>

      {/* 4. Standards */}
      {/*    Same Section + heading-24 shape as the saas-apps Stack
           section. The content is <UseCaseStack> (not the brand
           wall) because OSS standards are not brand logos: MIT
           license, public roadmap, deessejs CLI, accepted registry. */}
      <Section>
        <div className="flex flex-col divide-y divide-border">
          <div className="px-6 py-6 lg:px-10">
            <p className="text-heading-24 tracking-tighter text-balance [&:not(:first-child)]:mt-0">
              Built with the stack senior engineers ship on.
            </p>
          </div>
          <UseCaseStack items={[...STACK]} />
        </div>
      </Section>

      <UseCaseProcess title={'How an OSS project ships.'} steps={STEPS} />

      <UseCaseBuiltTemplates templates={BUILT_TEMPLATES} />

      {/* 6. Related */}      {/* 7. Related */}
      <RelatedUseCases items={RELATED} />

      <FinalCta />
    </div>
  )
}
