import { registryItem } from "@/shadcn-registry/item-helper.js"
import { gtggSource } from "@/shadcn-registry/generated-specimen-sources.js"

export const gtgg = registryItem({
  name: "gtgg",
  title: "Gtgg",
  description: "",
  source: gtggSource,
  target: "@/components/ui/gtgg.tsx",
  path: "components/ui/gtgg.tsx",
  categories: ["components"],
})
