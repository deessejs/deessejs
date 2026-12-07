import { orpc, type ORPCClient } from "@/lib/orpc"
import { PublicBlocksCatalog } from "@/components/organizations/catalogues/browse-blocks-catalog"
import { BlocksIcon } from "lucide-react"

type PublicBlock = Awaited<
  ReturnType<ORPCClient["blocks"]["list"]>
>["blocks"][number]

export default async function Page() {
  let blocks: PublicBlock[] = []
  let error: string | null = null
  try {
    blocks = (await orpc.blocks.list()).blocks
  } catch {
    error = "Public blocks could not be loaded. Refresh this page to try again."
  }
  return (
    <main className="space-y-8">
      <header className="space-y-3">
        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <BlocksIcon aria-hidden className="size-4" />
          Public catalogue
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Browse blocks
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Add public capabilities to a project in your workspace.
        </p>
      </header>
      <section aria-labelledby="public-blocks-catalog-heading">
        <h2 id="public-blocks-catalog-heading" className="sr-only">
          Public blocks catalog
        </h2>
        <PublicBlocksCatalog blocks={blocks} error={error} />
      </section>
    </main>
  )
}
