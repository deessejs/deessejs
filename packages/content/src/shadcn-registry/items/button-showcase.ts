import { registryItem } from "../item-helper.js"
import { ButtonShowcase } from "../specimens/button-showcase.js"

const SOURCE = `import { Button } from "@/components/ui/button"

export function ButtonShowcase() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button>Get started</Button>
      <Button variant="outline">View documentation</Button>
    </div>
  )
}
`

export const buttonShowcase = registryItem({
  name: "button-showcase",
  title: "Button Showcase",
  description: "A rendered Button example with primary and outline actions.",
  source: SOURCE,
  target: "@/components/examples/button-showcase.tsx",
  registryDependencies: ["button"],
})

export const buttonShowcaseSpecimen = ButtonShowcase
