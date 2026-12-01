import type { Metadata } from "next"

import { AsciiAquarium } from "@/components/aquarium/ascii-aquarium"

export const metadata: Metadata = {
  title: "ASCII Aquarium",
  description:
    "A quiet aquarium of glowing character fish, drifting shoals, and bubbles.",
}

export default function AquariumPage() {
  return (
    <section
      aria-label="ASCII aquarium"
      className="relative h-[calc(100svh-8rem)] min-h-[340px] w-full overflow-hidden bg-black"
    >
      <AsciiAquarium
        ariaLabel="Animated aquarium with glowing character fish, drifting shoals, and bubbles. Move the pointer to scatter the shoals and click to release bubbles."
        style={{ minHeight: 0 }}
      />
    </section>
  )
}
