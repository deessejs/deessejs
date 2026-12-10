import { Button } from "@/components/ui/button"

export function ButtonShowcase() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button>Get started</Button>
      <Button variant="outline">View documentation</Button>
    </div>
  )
}
