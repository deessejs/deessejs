import { Button } from "@workspace/ui/components/button"

export function HeroSection() {
  return (
    <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-6 py-20 text-center">
      <p className="text-sm font-medium text-muted-foreground">Build with confidence</p>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
        A clear starting point for your next project
      </h1>
      <p className="max-w-xl text-lg text-muted-foreground">
        A responsive hero section composed from accessible shared primitives.
      </p>
      <Button>Get started</Button>
    </section>
  )
}
