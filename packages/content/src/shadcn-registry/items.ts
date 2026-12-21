/**
 * The catalogue served by GET /r/registry.json. Each item is
 * the JSON shape defined by
 * https://ui.shadcn.com/docs/registry/registry-item-json.
 *
 * V2 ships the 3 components that have real source files in
 * packages/ui/src/components/: button, input, badge. The other
 * 12 components in components-list.ts (button-group,
 * split-button, icon-button, loading-button, input-search,
 * input-otp, input-tags, textarea, badge-dot, badge-removable,
 * badge-icon, badge-numeric) are documented in the catalogue
 * but not yet shipped as registry items. They will be added
 * as their primitives land in @workspace/ui.
 */
import { badge } from "@/shadcn-registry/items/badge.js"
import { button } from "@/shadcn-registry/items/button.js"
import { input } from "@/shadcn-registry/items/input.js"
import { gtgg } from "@/shadcn-registry/items/gtgg.js"
import type { RegistryCatalogueItem } from "@/shadcn-registry/item-helper.js"

const blocks: Record<string, RegistryCatalogueItem> = {}

export const ITEMS = {
  components: {
    button,
    input,
    badge,
    gtgg,
  },
  blocks,
} as const

export { isShipped } from "@/shadcn-registry/is-shipped.js"
