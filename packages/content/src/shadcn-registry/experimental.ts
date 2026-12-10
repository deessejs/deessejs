import { buttonShowcase } from "./items/button-showcase.js"
import { heroSection } from "./items/hero-section.js"

/** Experimental catalogue entries for isolated previews and fixtures. */
export const EXPERIMENTAL_ITEMS = {
  components: { "button-showcase": buttonShowcase },
  blocks: { "hero-centered": heroSection },
} as const
