"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { cn } from "@workspace/ui/lib/utils"

import { EcosystemCodeMockup } from "@/components/marketing/ecosystem-code-mockup"
import { DotGrid } from "@/components/marketing/dot-grid"
import type { EcosystemSlug } from "@/components/marketing/ecosystem-snippets"
import { ECOSYSTEM_TABS } from "@/components/marketing/ecosystem-tabs-data"

/**
 * Tabbed view of the four ecosystem tools: Errors, FP, DRPC,
 * Collections.
 *
 * Layout (mirrors `<SurfacesTabs>`):
 *   • On lg+ the panel is a 2-col CSS grid:
 *       `grid-cols-[minmax(320px,28rem)_1fr]`
 *     The four product cards stack on the LEFT (clamped between
 *     320px and 28rem), and the code mockup occupies the RIGHT
 *     column. Below lg, the grid collapses to a single column and
 *     stacks vertically: cards on top, mockup beneath.
 *   • The mockup is anchored to the bottom-right and translated
 *     25% right + 25% down so the visible portion sits in the
 *     bottom-right corner with margin in the upper-left — the same
 *     margin-break pattern as SurfacesTabs.
 *
 * Per-product cards on the left are tab triggers (all visible). The
 * active card picks up `bg-accent/40`.
 *
 * The four mockups are pre-rendered server-side by the parent
 * `<Ecosystem>` Server Component (which calls `shiki.codeToHtml` once
 * per snippet) and passed in via the `htmlBySlug` prop. This is
 * required by Next 16: a Client Component cannot render an async
 * Server Component as a child, so the highlighted HTML must travel
 * through the boundary as plain strings instead of as a rendered
 * subtree.
 */

export function EcosystemTabs({
  htmlBySlug,
}: {
  /** Pre-highlighted HTML for each tab's code mockup, keyed by slug. */
  htmlBySlug: Record<EcosystemSlug, { tabName: string; html: string }[]>
}) {
  const firstSlug = ECOSYSTEM_TABS[0]?.slug ?? "errors"

  return (
    <Tabs
      defaultValue={firstSlug}
      orientation="vertical"
      className="grid grid-cols-1 lg:grid-cols-[minmax(320px,28rem)_1fr]"
    >
      <TabsList
        aria-label="Ecosystem"
        className="flex h-auto w-full flex-col divide-y divide-border rounded-none! border-b border-border bg-transparent p-0 lg:border-r lg:border-b-0"
      >
        {ECOSYSTEM_TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <TabsTrigger
              key={tab.slug}
              value={tab.slug}
              disabled={tab.comingSoon}
              aria-disabled={tab.comingSoon || undefined}
              className={cn(
                "group flex h-auto w-full flex-col items-start gap-2 rounded-none border-0 bg-transparent p-6 text-left shadow-none",
                "text-foreground/60 hover:bg-accent/40 hover:text-foreground",
                "data-[state=active]:bg-accent/40 data-[state=active]:text-foreground",
                "[&:after]:hidden",
                tab.comingSoon &&
                  "cursor-not-allowed opacity-60 hover:bg-transparent hover:text-foreground/60"
              )}
            >
              <div className="flex w-full items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <Icon
                    className="size-4 shrink-0 text-foreground"
                    aria-hidden
                  />
                  <h3 className="!m-0 truncate text-heading-20 tracking-tight">
                    {tab.name}
                  </h3>
                </div>
                {tab.comingSoon ? (
                  <span
                    aria-label={`${tab.name} is coming soon`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] leading-[1.6] tracking-wider text-foreground uppercase"
                  >
                    <span
                      aria-hidden
                      className="size-1.5 rounded-full bg-foreground"
                    />
                    Coming soon
                  </span>
                ) : null}
              </div>
              <p className="!m-0 text-copy-14 leading-6 text-balance text-muted-foreground">
                {tab.description}
              </p>
              {tab.comingSoon ? (
                <span className="inline-flex items-center gap-1 pt-1 text-label-13 text-muted-foreground/60">
                  Coming soon
                </span>
              ) : (
                <Link
                  href={tab.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 pt-1 text-label-13 text-foreground underline-offset-4 hover:underline"
                  onClick={(event) => event.stopPropagation()}
                >
                  Learn more
                  <ArrowRight className="size-3" aria-hidden />
                </Link>
              )}
            </TabsTrigger>
          )
        })}
      </TabsList>

      {ECOSYSTEM_TABS.map((tab) => (
        <TabsContent
          key={tab.slug}
          value={tab.slug}
          className="relative mt-0 min-h-[320px] overflow-hidden outline-none lg:min-h-[480px]"
        >
          <DotGrid className="absolute inset-0" />

          <div className="absolute right-0 bottom-0 h-[110%] w-[110%] translate-x-[25%] translate-y-[25%] overflow-hidden">
            <EcosystemCodeMockup slug={tab.slug} files={htmlBySlug[tab.slug]} />
          </div>
        </TabsContent>
      ))}
    </Tabs>
  )
}
