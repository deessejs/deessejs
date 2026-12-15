import Link from "next/link"
import { DesignSystemCatalogue } from "@/components/admin/design-system/catalogue"
import type { ComponentProps } from "react"

export function DesignSystemRegistryView({
  kind,
  items,
}: {
  kind: "component" | "section"
  items: ComponentProps<typeof DesignSystemCatalogue>["items"]
}) {
  const title = kind === "component" ? "Components" : "Sections"
  const base = `/admin/design-system/${kind === "component" ? "components" : "sections"}`
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 inline-flex rounded-full border px-2.5 py-1 text-xs font-medium">
            {kind === "component" ? "registry:ui" : "registry:block"}
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Global registry. Draft source and previews are private to
            administrators.
          </p>
        </div>
        <Link
          className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
          href={`${base}/new`}
        >
          New {kind}
        </Link>
      </header>
      <DesignSystemCatalogue items={items} kind={kind} />
    </div>
  )
}
