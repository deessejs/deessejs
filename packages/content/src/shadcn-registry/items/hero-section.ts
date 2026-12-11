import { registryBlock } from "../item-helper.js"
import { heroSectionSource } from "../generated-specimen-sources.js"

export const heroSection = registryBlock({
  name: "hero-centered",
  title: "Centered Hero",
  description: "A responsive centered hero with a heading, description, and action.",
  source: heroSectionSource,
  target: "@/components/sections/hero-centered.tsx",
  registryDependencies: ["button"],
})
