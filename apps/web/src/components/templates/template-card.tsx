import Link from "next/link"
import Image from "next/image"

import { Card } from "@workspace/ui/components/card"
import { Badge } from "@workspace/ui/components/badge"
import { cn } from "@workspace/ui/lib/utils"

import type { CatalogTemplate as Template } from "@/lib/templates/catalog"
import {
  getTemplateImageUrl,
  isCommunityTemplate,
  templateDetailHref,
} from "@/lib/templates/catalog"
import { TemplateLabels } from "@/components/templates/template-labels"
import { TemplateProBadge } from "@/components/templates/template-pro-badge"

export type TemplateCardProps = {
  template: Template
  className?: string
}

/**
 * A clickable card representing one template in the index grid.
 *
 * Cards with images keep the tilted hero above the content. Imageless
 * cards begin directly with their title and metadata.
 *
 * Two chrome details matter for the hero:
 *
 * 1. The hero block has NO `overflow-hidden` on the outer panel. The
 *    rotation and translation push the visual outside the panel; that
 *    vertical overflow is intentional and what gives the card its
 *    "lifted" feel. Clipping happens on the surface (the panel is
 *    opaque, the content sits in front of it via z-10).
 *
 * 2. The content panel is `relative z-10` + `bg-background` + `flex-1`,
 *    identical to the `latest-guides-section.tsx` content block. Without
 *    the opaque background, the rotated image would bleed through the
 *    gaps between title / description / labels.
 *
 * The hero wrapper carries no border. Its tilted frame has its own
 * border because that belongs to the illustration, not the card chrome.
 *
 * Card height is flex-driven by the grid (see `template-grid.tsx`
 * `auto-rows-fr` + `flex` on `<li>` + `h-full` on the Card). The
 * shadcn Card ships with a `flex flex-col gap-(--card-spacing)`
 * layout and a `ring-1 ring-foreground/10` outline; both are
 * neutralised here (`gap-0`, `ring-0`) because the grid already
 * manages layout and spacing, and the page-level chrome provides
 * the outer frame. `overflow-hidden` on the Card contains the
 * rotated hero's visual overflow inside the card surface.
 */
export const TemplateCard = ({ template, className }: TemplateCardProps) => {
  const isCommunity = isCommunityTemplate(template)
  const imageUrl = getTemplateImageUrl(template)
  return (
    <Card
      className={cn(
        "group relative isolate h-full w-full min-w-0 gap-0 overflow-hidden rounded-none border-0 bg-background py-0 ring-0 transition-colors hover:bg-accent/40",
        className
      )}
    >
      <Link
        href={templateDetailHref(template)}
        aria-label={`View ${template.name} template`}
        className="flex h-full min-w-0 flex-col focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
      >
        {imageUrl ? (
          <div className="shrink-0 bg-background p-4">
            <div
              aria-hidden
              className={cn(
                "origin-bottom-right translate-x-[10%] translate-y-[10%] -rotate-3",
                "relative aspect-video overflow-hidden rounded-md border border-border bg-background"
              )}
            >
              <Image
                src={imageUrl}
                unoptimized={imageUrl === template.previewImageUrl}
                alt={`${template.name} preview`}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover"
              />
            </div>
          </div>
        ) : null}

        {/* `flex-1` lets the content fill image and imageless cards alike. */}
        <div
          className={cn(
            "relative z-10 flex min-h-40 flex-1 flex-col gap-4 bg-background p-6",
            imageUrl ? "border-t border-border" : ""
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <h2 className="!m-0 text-heading-20 tracking-tight text-balance lg:text-heading-24">
              {template.name}
            </h2>
            <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
              {isCommunity ? (
                <Badge variant="secondary">Community</Badge>
              ) : null}
              <TemplateProBadge
                {...(template.access === undefined
                  ? {}
                  : { access: template.access })}
              />
              <Badge variant="outline">{template.category}</Badge>
            </div>
          </div>
          <p className="!m-0 text-copy-14 leading-6 text-balance text-muted-foreground">
            {template.description}
          </p>
          <div className="mt-auto">
            <TemplateLabels labels={template.labels} />
          </div>
        </div>
      </Link>
    </Card>
  )
}
