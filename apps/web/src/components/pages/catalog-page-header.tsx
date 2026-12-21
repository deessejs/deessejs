import { FlickeringGrid } from "@/components/marketing/flickering-grid"

export function CatalogPageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description: string
}) {
  return (
    <header className="relative overflow-hidden border-b border-border">
      <FlickeringGrid
        className="absolute inset-0 z-0 opacity-60"
        squareSize={3}
        gridGap={5}
        flickerChance={0.15}
        maxOpacity={0.18}
        color="rgb(120, 120, 120)"
      />
      <div className="relative z-10 flex flex-col items-center gap-3 px-6 py-16 text-center sm:py-20 lg:py-24">
        <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
          {eyebrow}
        </p>
        <h1 className="text-heading-40 font-medium tracking-tight text-balance sm:text-heading-48 lg:text-heading-56">
          {title}
        </h1>
        <p className="max-w-2xl text-copy-18 leading-7 text-balance text-muted-foreground [&:not(:first-child)]:mt-0">
          {description}
        </p>
      </div>
    </header>
  )
}
