import { registryItem } from "../item-helper.js"
import { gtggSource } from "../generated-specimen-sources.js"

export const gtgg = registryItem({
  name: "gtgg",
  title: "Gtgg",
  description: "",
  source: gtggSource,
  target: "@/components/ui/gtgg.tsx",
  path: "components/ui/gtgg.tsx",
  categories: ["components"],
})
