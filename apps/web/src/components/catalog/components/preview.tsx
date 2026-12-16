"use client"

import type { CatalogueComponent } from "@/components/catalog/components/catalogue"

type Props = {
  slug: CatalogueComponent["slug"]
}

/**
 * Live preview of a single component. Renders the actual
 * `@workspace/ui` primitive(s) in a compact arrangement sized to
 * the 16:9 preview slot of the leaf page.
 *
 * Slugs not matched below fall through to a "Preview coming in
 * V3" placeholder.
 */
export function ComponentPreview({ slug }: Props) {
  return (
    <div className="flex aspect-video w-full shrink-0 items-center justify-center bg-muted/40">
      {renderPreview(slug)}
    </div>
  )
}

import { renderPreview } from "@/components/catalog/components/preview-renderer"

// ── small interactive sub-components ───────────────────────────

export { SearchPreview, OtpPreview, TagsPreview } from "@/components/catalog/components/preview-interaction-demos"
