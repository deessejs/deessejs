import { orpc } from "@/lib/orpc"
import { OrganizationBlocksPage } from "@/components/organizations/blocks/organization-blocks-page"

export default async function Page({
  params,
}: {
  params: Promise<{ organization_slug: string }>
}) {
  const { organization_slug } = await params
  let blocks: Awaited<
    ReturnType<typeof orpc.organization.blocks.list>
  >["blocks"] = []
  let error: string | null = null
  try {
    blocks = (
      await orpc.organization.blocks.list({
        organizationSlug: organization_slug,
      })
    ).blocks
  } catch {
    error = "Couldn't load organization blocks. Try again."
  }
  return (
    <section aria-labelledby="organization-blocks-heading">
      <OrganizationBlocksPage
        blocks={blocks}
        error={error}
        heading={
          <h1
            id="organization-blocks-heading"
            className="text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            Blocks
          </h1>
        }
      />
    </section>
  )
}
