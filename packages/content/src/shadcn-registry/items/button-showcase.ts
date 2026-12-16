import { registryItem } from "../item-helper.js"
import { buttonShowcaseSource } from "../generated-specimen-sources.js"

export const buttonShowcase = registryItem({
  name: "button-showcase",
  title: "Button Showcase",
  description: "A rendered Button example with primary and outline actions.",
  source: buttonShowcaseSource,
  target: "@/components/examples/button-showcase.tsx",
  registryDependencies: ["button"],
})

