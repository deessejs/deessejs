import { requireAdmin } from "@/lib/admin-auth"
import { orpc } from "@/lib/orpc"
import { AdminOfficialBlocksCatalog } from "@/components/admin/blocks/admin-official-blocks-catalog"
import {
  AdminOfficialBlockCreateButton,
  AdminOfficialBlockCreationProvider,
} from "@/components/admin/blocks/admin-official-block-create-button"
import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { BlocksIcon } from "lucide-react"

export default async function Page() {
  await requireAdmin()
  const result = await orpc.admin.blocks.listOfficial()
  const { blocks } = result

  return (
    <AdminOfficialBlockCreationProvider>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-bold tracking-tight">
              Official Blocks
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage platform-owned capability blocks in the public catalog.
            </p>
          </div>
          <AdminOfficialBlockCreateButton label="Add official block" />
        </header>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BlocksIcon
                aria-hidden
                className="size-4 text-muted-foreground"
              />
              Platform catalog
            </CardTitle>
            <CardDescription>
              Official blocks are published as soon as their pinned GitHub
              revision passes descriptor validation.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <Badge variant="secondary">
              {blocks.length} {blocks.length === 1 ? "official block" : "official blocks"}
            </Badge>
            <p className="text-sm text-muted-foreground">
              Community submissions continue through the review queue.
            </p>
          </CardContent>
        </Card>

        <section aria-labelledby="official-blocks-catalog-heading">
          <h2 id="official-blocks-catalog-heading" className="sr-only">
            Official blocks catalog
          </h2>
          {blocks.length === 0 ? (
            <section className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-16 text-center">
              <h3 className="text-lg font-semibold">No official blocks yet</h3>
              <p className="max-w-md text-sm text-muted-foreground">
                Add a public GitHub repository containing a valid
                deesse-block.json descriptor.
              </p>
              <AdminOfficialBlockCreateButton label="Add the first official block" />
            </section>
          ) : (
            <AdminOfficialBlocksCatalog blocks={blocks} />
          )}
        </section>
      </div>
    </AdminOfficialBlockCreationProvider>
  )
}
