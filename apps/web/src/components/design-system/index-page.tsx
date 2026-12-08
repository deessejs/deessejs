import Link from "next/link"

import { REFERENCE_NAV_GROUPS, REFERENCE_PAGES } from "./data"
import { SourceLink, SpecimenPanel } from "./common"

export function IndexPage({
  id,
}: {
  id: "foundations" | "components" | "patterns"
}) {
  const group = REFERENCE_NAV_GROUPS.find((item) => item.indexId === id)
  if (!group) return null

  return (
    <div className="space-y-8">
      <section className="space-y-4" aria-labelledby="group-pages-heading">
        <h2 id="group-pages-heading" className="text-heading-24">
          Pages in {group.title.toLowerCase()}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {group.pageIds.map((pageId) => {
            const page = REFERENCE_PAGES[pageId]
            return (
              <Link
                key={page.id}
                href={page.path}
                className="rounded-sm border border-border bg-card p-5 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <h3 className="text-heading-16">{page.title}</h3>
                <p className="mt-2 text-copy-13 text-muted-foreground">
                  {page.description}
                </p>
              </Link>
            )
          })}
        </div>
      </section>
      {id === "foundations" ? (
        <SpecimenPanel title="Foundation workflow" kind="Rule">
          <ol className="list-inside list-decimal space-y-2 text-copy-14 text-muted-foreground">
            <li>Find the token or layout rule in DESIGN.md.</li>
            <li>
              Compare the real shared CSS and current page implementation.
            </li>
            <li>
              Review the same content at desktop and mobile widths, in both
              themes when relevant.
            </li>
          </ol>
        </SpecimenPanel>
      ) : null}
      {id === "components" ? (
        <SpecimenPanel title="Component ownership" kind="Shipped example">
          <p className="text-copy-14 text-muted-foreground">
            Shared primitives are implemented in <code>packages/ui</code>. This
            reference displays those primitives and the existing marketing
            navigation; it does not add another component library.
          </p>
          <p className="text-copy-14 text-muted-foreground">
            For isolated interaction and component documentation, continue to{" "}
            <SourceLink href="https://storybook.deessejs.com">
              the public Storybook
            </SourceLink>
            .
          </p>
        </SpecimenPanel>
      ) : null}
      {id === "patterns" ? (
        <SpecimenPanel title="Pattern boundary" kind="Rule">
          <p className="text-copy-14 text-muted-foreground">
            Pattern pages reuse current apps/web UI or synthetic fixtures. A
            specimen does not authorize changes to an existing product journey.
          </p>
          <p className="text-copy-14 text-muted-foreground">
            The template and registry APIs are not called from this reference.
            Real template data continues to come from the existing catalogue
            flow.
          </p>
        </SpecimenPanel>
      ) : null}
    </div>
  )
}
