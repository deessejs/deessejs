import type { Metadata } from "next"
import { codeToHtml } from "shiki"
import { RelatedUseCases } from "@/components/product/use-case/related-use-cases"

import { Section } from "@/components/marketing/section"
import { SectionHeader } from "@/components/marketing/section-header"
import { UseCaseHero } from "@/components/product/use-case/use-case-page"
import { TechStackGrid } from "@/components/marketing/tech-stack-grid"
import { UseCaseTabs } from "@/components/product/use-case/use-case-tabs"
import { SAAS_SNIPPETS } from "@/components/product/use-case/saas-snippets"
import {
  UseCaseBuiltTemplates,
  UseCaseProcess,
} from "@/components/product/use-case/use-case-sections"
import { FinalCta } from "@/components/pages/use-cases/final-cta"
import { APP_CONFIG } from "@/lib/app-config"

import { BUILT_TEMPLATES, RELATED, STACK, STEPS } from "@/app/(product)/use-cases/saas-apps/saas-apps-content"
import { PILLARS_GROUP_1, PILLARS_GROUP_2 } from "@/app/(product)/use-cases/saas-apps/saas-apps-pillars"

export const metadata: Metadata = {
  title: "SaaS apps | DeesseJS",
  description:
    "Multi-tenant B2B SaaS with auth, billing, jobs, mail, DB, admin, and a working API on day one.",
  alternates: {
    canonical: "/use-cases/saas-apps",
  },
  openGraph: {
    title: "SaaS apps | DeesseJS",
    description:
      "Multi-tenant B2B SaaS with auth, billing, jobs, mail, DB, admin, and a working API on day one.",
    siteName: APP_CONFIG.name,
    locale: "en_US",
    url: "/use-cases/saas-apps",
  },
  twitter: {
    card: "summary_large_image",
    title: "SaaS apps | DeesseJS",
    description:
      "Multi-tenant B2B SaaS with auth, billing, jobs, mail, DB, admin, and a working API on day one.",
  },
}

/**
 * Page wrapper. The wrapper's outer border + bg is provided by
 * GlobalLayout in apps/web/src/app/layout.tsx -- we don't render
 * our own card frame, so the page sits flush inside the global
 * card with the same border treatment as the rest of the
 * marketing surface.
 */
export default async function SaasAppsPage() {
  // Pre-render the eight saas pillar snippets server-side via Shiki,
  // so the UseCaseTabs Client Component below receives plain
  // highlighted HTML strings (Next 16 forbids async Server Components
  // as children of Client Components). Same pattern as the homepage
  // Ecosystem section and the /cli CliStart section.
  const htmlBySlug: Record<string, { tabName: string; html: string }[]> = {
    auth: [],
    billing: [],
    admin: [],
    database: [],
    api: [],
    mcp: [],
    jobs: [],
    mail: [],
  }

  await Promise.all(
    Object.entries(SAAS_SNIPPETS).flatMap(([slug, snippet]) =>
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
      {/* 1. Hero -- one-promise framing */}
      <UseCaseHero
        category="SaaS"
        title="Production-grade B2B SaaS, out of the box."
        body="In one click, you have a working SaaS app. Auth, billing, jobs, mail, and the operator console wired against the same contract as the rest of your stack. Eight pillars, not twelve capabilities. The registry ships them before the first commit."
        primaryCta={{
          label: "Use it yourself",
          href: "/templates",
        }}
        secondaryCta={{
          label: "Discuss a project",
          href: "/enterprise",
        }}
      />

      {/* 2. What's in the box -- 4+4 mirrored tabs.
           Customer surface (Auth, Billing, Admin, Database) reads
           first with tabs LEFT and a Shiki peek on the RIGHT. Behind
           the curtain (API, MCP, Jobs, Mail) follows as its own
           <Section> with the same Tabs component flipped (tabs RIGHT,
           peek LEFT). The sub-eyebrow names the boundary so the reader
           can follow the seam between the two halves. Two <Section>s
           keep the page's border rhythm identical to the rest of the
           marketing surface (one border-b per section). */}
      <Section>
        <SectionHeader
          eyebrow="What's in the box"
          title="Eight pillars. One working SaaS."
          subtitle="The sub-systems every SaaS needs, wired against the same contract before the first commit. Two halves: what your customers see, and what keeps it running."
          bordered={true}
        />
        <UseCaseTabs pillars={PILLARS_GROUP_1} htmlBySlug={htmlBySlug} />
      </Section>

      <Section>
        <SectionHeader
          eyebrow="Behind the curtain"
          title="What keeps a SaaS running."
          subtitle="The four sub-systems an on-call engineer names first. Same contracts, same registry, same auth, just on the other side of the same RPC."
          bordered={true}
        />
        <UseCaseTabs
          pillars={PILLARS_GROUP_2}
          htmlBySlug={htmlBySlug}
          reverse
        />
      </Section>

      {/* 3. Stack */}
      {/*    Same TechStackGrid + same Section shape as the homepage
           and /pricing. Header row on top, brand wall underneath. The
           brand tiles rotate on a swap animation, so the surface
           reads as a living tech stack rather than a static logo dump. */}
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

      <UseCaseProcess title="How a SaaS ships." steps={STEPS} />

      <UseCaseBuiltTemplates templates={BUILT_TEMPLATES} />

      {/* 6. Related */}      {/* 6. Related */}
      <RelatedUseCases items={RELATED} />

      {/* 7. Final CTA */}
      <FinalCta />
    </div>
  )
}
