import { gtgg } from "./items/gtgg.js"

/** Git-owned representation of the production-published registry entry. */
export const GIT_DESIGN_SYSTEM_ENTRIES = [
  {
    kind: "component" as const,
    slug: "gtgg",
    name: "gtgg",
    type: "registry:ui" as const,
    version: 1,
    metadata: {
      title: "Gtgg",
      description: "",
      category: "components",
      tags: [] as string[],
      sortOrder: 0,
    },
    registryItem: gtgg,
    previewPath: null,
    contentDigest: "22e369fb5a57728718cf6cf076760b431aaa3bdc651aa7156c867d55ed8be437",
  },
] as const
