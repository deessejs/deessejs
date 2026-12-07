import { requireAdmin } from "@/lib/admin-auth"
import { orpc } from "@/lib/orpc"
import { AdminOfficialBlocksPage } from "@/components/admin/blocks/admin-official-blocks-page"

export default async function Page() {
  await requireAdmin()
  const result = await orpc.admin.blocks.listOfficial()
  return (
    <section aria-labelledby="official-blocks-heading">
      <AdminOfficialBlocksPage
        blocks={result.blocks}
        heading={
          <div className="flex flex-col gap-2">
            <h1
              id="official-blocks-heading"
              className="text-3xl font-bold tracking-tight"
            >
              Official Blocks
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage platform-owned capability blocks in the public catalog.
            </p>
          </div>
        }
      />
    </section>
  )
}
