
type Props = {
  /**
   * Slug of the component the card represents. Each card on the
   * `/components` index renders the actual shadcn primitive (not
   * a generic Button) — the category derives from the slug
   * prefix so the preview maps 1:1 to what the category page
   * drills into.
   */
  slug: string
}

/**
 * Mini-preview of a single component, rendered inside the
 * `aspect-video` slot at the top of each catalogue card on
 * `/components`. Renders the actual shadcn primitive for the
 * slug — Buttons for the button category, Inputs for the input
 * category, Badges for the badge category. Variants/sizes
 * showcase the primitive's range without committing to
 * per-component custom UI.
 */
export function ComponentCardPreview({ slug }: Props) {
  return (
    <div className="flex aspect-video w-full shrink-0 items-center justify-center bg-muted/40">
      {renderPreview(slug)}
    </div>
  )
}

import { renderPreview } from "@/components/catalog/components/card-preview-renderers"
