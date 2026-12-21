"use client"

import { usePathname } from "next/navigation"
import { cn } from "@workspace/ui/lib/utils"
import { ConwayGrid } from "@/components/footers/conway-grid"

// ----------------------------------------------------------------------
// ConwayBand: the only component the footer imports. Renders the
// interactive grid. Keys <ConwayGrid /> by pathname so every
// client-side navigation reseeds the simulation.
// ----------------------------------------------------------------------

export function ConwayBand({ className }: { className?: string }) {
  const pathname = usePathname()
  return (
    <div className={cn("flex flex-col", className)}>
      <ConwayGrid key={pathname} />
    </div>
  )
}
