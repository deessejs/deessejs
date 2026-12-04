import Link from "next/link"
import { ArrowRight, ChevronRight } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { FlickeringGrid } from "@/components/marketing/flickering-grid"
import { SUBMIT_TEMPLATE_URL } from "@/lib/templates/urls"

export function TemplatesPageHeader() {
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
          Templates
        </p>
        <h1 className="text-heading-40 font-medium tracking-tight text-balance sm:text-heading-48 lg:text-heading-56">
          Production-ready starters.
        </h1>
        <p className="max-w-2xl text-copy-18 leading-7 text-balance text-muted-foreground [&:not(:first-child)]:mt-0">
          Browse templates publicly. CLI initialization of a paid template
          requires an authenticated CLI session, an active organization, and an
          assigned Pro seat.
        </p>
      </div>
    </header>
  )
}

export function TemplatesEmptyState() {
  return (
    <section
      data-testid="templates-empty"
      className="flex flex-col items-center justify-center border border-dashed border-border px-6 py-16 text-center"
    >
      <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
        No templates
      </p>
      <p className="mt-3 max-w-md text-base text-pretty text-muted-foreground">
        The registry is empty right now. Try the CLI:{" "}
        <code className="text-copy-14-mono text-foreground">deessejs list</code>.
      </p>
    </section>
  )
}

export function TemplateSubmissionLink() {
  return (
    <Link
      href={SUBMIT_TEMPLATE_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Submit your template to the registry"
      className="flex flex-col items-start gap-3 rounded-none border-t border-border bg-background p-4 transition-colors hover:bg-accent/30 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-col gap-1">
        <span className="text-label-14 font-semibold tracking-tight text-foreground">
          Ship your template to the registry
        </span>
        <span className="text-copy-13 text-muted-foreground">
          Open a PR on deessejs/deessejs. Slug, category, and labels are
          collected via the form.
        </span>
      </div>
      <span className="text-label-14 whitespace-nowrap text-foreground underline-offset-4 group-hover:underline">
        Submit your template
        <ChevronRight className="ml-1 inline-block size-3" aria-hidden />
      </span>
    </Link>
  )
}

export function TemplatesPageCallToAction() {
  return (
    <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
      <div className="flex flex-col gap-4 p-6 lg:p-10">
        <p className="text-label-13 text-muted-foreground">Ready to ship?</p>
        <h2 className="text-heading-32 tracking-tight text-balance lg:text-heading-40">
          Browse the registry. Or ship with us.
        </h2>
        <p className="max-w-xl text-copy-16 leading-7 text-muted-foreground [&:not(:first-child)]:mt-0">
          Install the CLI to scaffold a project in under five minutes, or talk
          to our engineering team if you need a hand. Same templates, same
          contracts, same guarantees.
        </p>
      </div>
      <div className="flex flex-col items-stretch justify-center gap-4 p-6 lg:p-10">
        <Button asChild size="lg">
          <Link href="/knowledge-base/guides/install-deessejs-cli">
            Install the CLI
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </Button>
        <Button variant="outline" size="lg" asChild>
          <Link href="/templates">Browse the registry</Link>
        </Button>
      </div>
    </div>
  )
}
