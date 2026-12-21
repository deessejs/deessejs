import type { ReactNode } from "react"

export function AdminTemplatesScreen({
  createButton,
  catalog,
}: {
  createButton: ReactNode
  catalog: ReactNode
}) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">Templates</h1>
          <p className="text-sm text-muted-foreground">
            Manage the official catalog and its GitHub repository snapshots.
          </p>
        </div>
        {createButton}
      </header>

      <section aria-labelledby="admin-template-catalog-heading">
        <h2 id="admin-template-catalog-heading" className="sr-only">
          Official template catalog
        </h2>
        {catalog}
      </section>
    </div>
  )
}
