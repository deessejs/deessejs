import Link from "next/link"
import { requireAdmin } from "@/lib/admin-auth"
import { orpc } from "@/lib/orpc"
import { DesignSystemCatalogue } from "@/components/admin/design-system/catalogue"

export default async function DesignSystemPage() {
  await requireAdmin()
  const { items } = await orpc.admin.designSystem.list()
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Design system registry
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage versioned Components and Sections in the public shadcn
            registry.
          </p>
        </div>
        <Link
          className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
          href="/admin/design-system/new"
        >
          Add item
        </Link>
      </header>
      <DesignSystemCatalogue items={items} />
    </div>
  )
}
