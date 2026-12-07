import Link from "next/link"

type UseCaseStep = { heading: string; body: string }
type BuiltTemplate = { slug: string; title: string; body: string }

export function UseCaseProcess({
  title,
  steps,
}: {
  title: string
  steps: ReadonlyArray<UseCaseStep>
}) {
  return (
    <div className="grid grid-cols-1 border-t border-border lg:grid-cols-12 lg:divide-x lg:divide-border">
      <div className="flex flex-col justify-center gap-3 p-6 lg:col-span-3 lg:p-10">
        <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
          Process
        </p>
        <h2 className="max-w-2xl text-heading-32 font-medium tracking-tight text-balance lg:text-heading-40">
          {title}
        </h2>
      </div>
      <ol className="grid grid-cols-1 divide-y divide-border border-0 !p-0 md:grid-cols-3 md:divide-x md:divide-y-0 lg:col-span-9">
        {steps.map((step, index) => (
          <li key={step.heading} className="flex flex-col gap-3 p-6 lg:p-8">
            <span className="font-mono text-copy-13 text-muted-foreground">
              Step {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className="text-heading-20 font-medium tracking-tight text-foreground">
              {step.heading}
            </h3>
            <p className="text-copy-14 leading-6 text-muted-foreground">
              {step.body}
            </p>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function UseCaseBuiltTemplates({
  templates,
}: {
  templates: ReadonlyArray<BuiltTemplate>
}) {
  return (
    <section className="flex flex-col border-t border-border">
      <div className="flex flex-col gap-3 border-b border-border px-6 py-10 lg:px-10 lg:py-12">
        <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
          Built on this
        </p>
        <h2 className="max-w-3xl text-heading-32 font-medium tracking-tight text-balance lg:text-heading-40">
          Four templates, each on its own surface.
        </h2>
        <p className="max-w-3xl text-copy-16 leading-7 text-muted-foreground [&:not(:first-child)]:mt-0">
          Production-ready starter templates, each deployed at its own URL. Used
          as the reference set for what the registry can ship.
        </p>
      </div>
      <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0 sm:divide-border lg:grid-cols-4">
        {templates.map((template) => (
          <Link
            key={template.slug}
            href="#"
            aria-label={`Visit ${template.slug}`}
            className="group flex flex-col transition-colors hover:bg-accent/40"
          >
            <div
              aria-hidden
              className="aspect-[16/10] w-full border-b border-border bg-muted/40 transition-colors group-hover:bg-muted/60"
            />
            <div className="flex flex-1 flex-col gap-2 p-6">
              <h3 className="font-mono text-copy-16 font-medium text-foreground">
                {template.title}
              </h3>
              <p className="text-copy-14 leading-6 text-muted-foreground">
                {template.body}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
