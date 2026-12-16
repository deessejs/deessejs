import type { ReactNode } from "react"

export function AdminProjectInquiriesScreen({
  workspace,
}: {
  workspace: ReactNode
}) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Project inquiries</h1>
        <p className="text-sm text-muted-foreground">
          Review and track requests submitted by prospective customers.
        </p>
      </header>

      <section aria-labelledby="project-inquiries-heading">
        <h2 id="project-inquiries-heading" className="sr-only">
          Inquiry filters and inbox
        </h2>
        {workspace}
      </section>
    </div>
  )
}
