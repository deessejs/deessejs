import { gtgg } from "@/shadcn-registry/items/gtgg.js"
import type { RegistryCatalogueItem } from "@/shadcn-registry/item-helper.js"

/** Git-owned representation of the production-published registry entry. */
export type GitDesignSystemEntry = {
  kind: "component" | "section"
  slug: string
  name: string
  type: "registry:ui" | "registry:block"
  version: number
  metadata: { title: string; description: string; category: string; tags: string[]; sortOrder: number }
  registryItem: RegistryCatalogueItem
  previewPath: string | null
  contentDigest: string
}

export const GIT_DESIGN_SYSTEM_ENTRIES: GitDesignSystemEntry[] = [
  {
    kind: "component",
    slug: "gtgg",
    name: "gtgg",
    type: "registry:ui",
    version: 1,
    metadata: {
      title: "Gtgg",
      description: "",
      category: "components",
      tags: [],
      sortOrder: 0,
    },
    registryItem: gtgg,
    previewPath: null,
    contentDigest: "22e369fb5a57728718cf6cf076760b431aaa3bdc651aa7156c867d55ed8be437",
  },
] as const
