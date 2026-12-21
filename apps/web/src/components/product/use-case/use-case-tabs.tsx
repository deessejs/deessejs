"use client"

import {
  Tabs,
  TabsContent,
} from "@workspace/ui/components/tabs"
import { cn } from "@workspace/ui/lib/utils"

import { EcosystemCodeMockup } from "@/components/marketing/ecosystem-code-mockup"
import { DotGrid } from "@/components/marketing/dot-grid"
import { UseCaseTabList } from "@/components/product/use-case/use-case-tab-list"

/**
 * Tabbed view of four use-case pillars, used twice on every
 * `/use-cases/{slug}` page to render the 8 pillars as a
 * mirrored 4+4 (customer surface + behind the curtain).
 *
 * Layout: same 2-col CSS grid as `<EcosystemTabs>` and
 * `<CliStartTabs>`:
 *   - On lg+ the panel is
 *     `grid-cols-[minmax(320px,28rem)_1fr]`.
 *     Cards stack on one side (clamped 320px-28rem), the code
 *     mockup occupies the other side.
 *   - Below lg the grid collapses to a single column; cards
 *     stack on top, mockup below.
 *   - The mockup is anchored to the column's far edge and
 *     translated 25% along that axis + 25% down, so the visible
 *     portion sits in the far corner with margin in the
 *     near corner. Same margin-break pattern as SurfacesTabs and
 *     EcosystemTabs.
 *
 * Two-axis flip via the `reverse` prop:
 *   - reverse=false (default) : tabs LEFT, mockup RIGHT. The
 *     mockup is anchored bottom-right and translated right
 *     +25% / down +25%.
 *   - reverse=true            : tabs RIGHT, mockup LEFT. The
 *     mockup is anchored bottom-left and translated left
 *     -25% / down +25%; the TabsList picks up a left border
 *     instead of a right border.
 *
 * The flip is wired via explicit grid placement on both the
 * TabsList and the TabsContent (Radix's auto-flow otherwise
 * leaves both children in column 1 when reverse is true).
 * `<EcosystemCodeMockup>` and `<DotGrid>` are reused without
 * modification - the mockup is `slug: string` typed so any
 * use-case pillar slug drops in.
 *
 * Per-pillar cards on the visible side are TabsTriggers
 * (icon + title + description + "Read the pillar" link). The
 * active card picks up `bg-accent/40`.
 *
 * Pre-rendered Shiki HTML travels through the boundary as
 * plain strings (`htmlBySlug`) because Next 16 forbids async
 * Server Components as children of Client Components.
 */

export type UseCaseTab = {
  slug: string
  title: string
  description: string
  iconName: string
}

export function UseCaseTabs({
  pillars,
  htmlBySlug,
  reverse = false,
  className,
}: {
  pillars: ReadonlyArray<UseCaseTab>
  htmlBySlug: Record<string, { tabName: string; html: string }[]>
  reverse?: boolean
  className?: string
}) {
  const firstSlug = pillars[0]?.slug ?? "auth"

  return (
    <Tabs
      defaultValue={firstSlug}
      orientation="vertical"
      className={cn(
        "grid grid-cols-1 lg:grid-cols-[minmax(320px,28rem)_1fr]",
        className
      )}
    >
      <UseCaseTabList pillars={pillars} reverse={reverse} />

      {pillars.map((tab) => (
        <TabsContent
          key={tab.slug}
          value={tab.slug}
          // Place the active content panel in column 2 by default
          // (mockup on the right). When `reverse`, swap to column 1
          // so the mockup lives on the left side instead.
          className={cn(
            "relative mt-0 min-h-[320px] overflow-hidden outline-none lg:min-h-[480px]",
            reverse
              ? "lg:col-start-1 lg:row-start-1"
              : "lg:col-start-2 lg:row-start-1"
          )}
        >
          <DotGrid className="absolute inset-0" />
          <div
            className={cn(
              "absolute bottom-0 h-[110%] w-[110%] translate-y-[25%] overflow-hidden",
              reverse
                ? "left-0 -translate-x-[25%]"
                : "right-0 translate-x-[25%]"
            )}
          >
            <EcosystemCodeMockup
              slug={tab.slug}
              files={htmlBySlug[tab.slug] ?? []}
            />
          </div>
        </TabsContent>
      ))}
    </Tabs>
  )
}
