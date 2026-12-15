import { Suspense } from "react"
import { orpc } from "@/lib/orpc"
import { readWorkspaceOrganization } from "@/lib/workspace-organization"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import {
  OrganizationBlockCreateButton,
  OrganizationBlockEmptyState,
  OrganizationBlocksDescription,
} from "@/components/organizations/blocks/organization-block-interactions.tsx"
import { OrganizationBlocksCatalog } from "@/components/organizations/blocks/organization-blocks-catalog.tsx"
import { importOrganizationBlock, submitOrganizationBlock } from "./actions"
import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { BlocksIcon } from "lucide-react"

export default async function Page({
  params,
}: {
  params: Promise<{ organization_slug: string }>
}) {
  const { organization_slug } = await params
  const organization = await readWorkspaceOrganization(organization_slug)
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
    <div className="flex w-full flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Library
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Blocks
          </h1>
          <OrganizationBlocksDescription name={organization.name} />
        </div>
        <Suspense fallback={null}>
          <OrganizationBlockCreateButton
            canManage={hasManagingRole(organization.role)}
            onImport={importOrganizationBlock.bind(null, organization_slug)}
          />
        </Suspense>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BlocksIcon aria-hidden className="size-4 text-muted-foreground" />
            Organization Blocks
          </CardTitle>
          <CardDescription>
            Import a GitHub repository with a valid deesse-block.json
            descriptor, then submit a pinned revision for community review.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{blocks.length} total</Badge>
            <Badge>
              {
                blocks.filter((block) => block.publicationState === "current")
                  .length
              }{" "}
              published
            </Badge>
            <Badge variant="outline">
              {
                blocks.filter((block) => block.reviewStatus === "pending")
                  .length
              }{" "}
              in review
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Published revisions stay available while updates are reviewed.
          </p>
        </CardContent>
      </Card>

      <section aria-labelledby="organization-block-catalog-heading">
        <h2 id="organization-block-catalog-heading" className="sr-only">
          Organization block catalog
        </h2>
        {error ? (
          <p
            className="rounded-md border border-destructive/30 p-4 text-sm text-destructive"
            role="alert"
          >
            {error}
          </p>
        ) : blocks.length === 0 ? (
          <OrganizationBlockEmptyState
            canManage={hasManagingRole(organization.role)}
            onImport={importOrganizationBlock.bind(null, organization_slug)}
          />
        ) : (
          <OrganizationBlocksCatalog
            blocks={blocks}
            canManage={hasManagingRole(organization.role)}
            onSubmitBlock={submitOrganizationBlock.bind(
              null,
              organization_slug
            )}
          />
        )}
      </section>
    </div>
  )
}
