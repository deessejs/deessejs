"use client"

import { useDebouncedValue } from "@/hooks/catalog/use-debounced-value"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { ButtonPreviewDemo } from "./button-preview-demo"
import type { CatalogueComponent } from "./catalogue"
import { SearchPreview, OtpPreview, TagsPreview } from "./preview-interaction-demos.js"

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

import { renderPreview } from "./preview-renderer.js"

// ── small interactive sub-components ───────────────────────────

export { SearchPreview, OtpPreview, TagsPreview } from "./preview-interaction-demos.js"
