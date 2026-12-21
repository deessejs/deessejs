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
import { MOBILE_BACKEND_SNIPPETS } from "@/components/product/use-case/mobile-backend-snippets"
import { UseCaseBuiltTemplates, UseCaseProcess } from "@/components/product/use-case/use-case-sections"
import { FinalCta } from "@/components/pages/use-cases/final-cta"

import { GROUP_1, GROUP_2 } from "@/app/(product)/use-cases/mobile-backend/mobile-backend-tabs"

import { BUILT_TEMPLATES, RELATED, STACK, STEPS } from "@/app/(product)/use-cases/mobile-backend/mobile-backend-content"
export const metadata: Metadata = {
  title: "Mobile backend | DeesseJS",
  description:
    "Auth, sync, and push notifications for native apps, on the same backend.",
}

export default async function MobileBackendPage() {
  const htmlBySlug: Record<string, { tabName: string; html: string }[]> = {
    "better-auth-session": [],
    "drizzle-offline-queue": [],
    "expo-push-relay": [],
    "otel-client-span": [],
    "app-attest": [],
    "conflict-resolve": [],
    "targeting-query": [],
    "crash-correlate": [],
  }

  await Promise.all(
    Object.entries(MOBILE_BACKEND_SNIPPETS).flatMap(([slug, snippet]) =>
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
        category="Mobile"
        title="The same backend, with a transport that fits the client."
        body="JSON or gRPC over the same contracts the web app uses. No separate mobile auth flow to maintain."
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
          title="The four sub-systems every mobile app needs."
          subtitle="Eight capabilities grouped by the buyer-side question they answer. Two halves: what the user does on the device, and what keeps the app in sync with the backend."
          bordered={true}
        />
        <UseCaseTabs pillars={GROUP_1} htmlBySlug={htmlBySlug} />
      </Section>

      {/* 3. Behind the curtain — 4 tabs (device), mirrored. */}
      <Section>
        <SectionHeader
          eyebrow="Behind the curtain"
          title="What keeps a mobile app in sync."
          subtitle="The four sub-systems a mobile engineer names first. App Attest, conflict resolution, targeting query, crash correlation — all on the same typed contract as the web app."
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

      <UseCaseProcess title={'How a mobile backend ships.'} steps={STEPS} />

      <UseCaseBuiltTemplates templates={BUILT_TEMPLATES} />

      {/* 6. Related */}      {/* 6. Related */}
      <RelatedUseCases items={RELATED} />

      <FinalCta />
    </div>
  )
}
