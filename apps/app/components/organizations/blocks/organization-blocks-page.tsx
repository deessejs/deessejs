"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { PlusIcon, BlocksIcon } from "lucide-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import { AddOrganizationBlockDialog } from "./add-organization-block-dialog"
import { SubmitOrganizationBlockDialog } from "./submit-organization-block-dialog"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { useOrganization } from "@/hooks/workspace/use-organization"

export { type OrganizationBlock } from "./organization-block-types"
import type { OrganizationBlock } from "./organization-block-types"
import { BlocksTable } from "./organization-blocks-table"


export function OrganizationBlocksPage({
  blocks,
  error,
}: {
  blocks: OrganizationBlock[]
  error: string | null
}) {
  const { slug: organizationSlug, name: organizationName, role } = useOrganization()
  const canManage = hasManagingRole(role)
  const router = useRouter()
  const searchParams = useSearchParams()
  const [addOpen, setAddOpen] = useState(searchParams.get("create") === "1")
  const [selectedBlock, setSelectedBlock] = useState<OrganizationBlock | null>(
    null
  )

  return (
    <div className="flex w-full flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Library</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Blocks</h1>
          <p className="text-sm text-muted-foreground">
            DeesseJS capabilities managed by {organizationName}.
          </p>
        </div>
        {canManage ? (
          <Button onClick={() => setAddOpen(true)}>
            <PlusIcon aria-hidden />
            Add block
          </Button>
        ) : null}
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

      {error ? (
        <p
          className="rounded-md border border-destructive/30 p-4 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : blocks.length === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-16 text-center">
          <h2 className="text-lg font-semibold">No blocks yet</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            {canManage
              ? "Import a public GitHub repository containing deesse-block.json to create the first private block."
              : "An organization owner or admin can import the first block."}
          </p>
          {canManage ? (
            <Button onClick={() => setAddOpen(true)}>
              <PlusIcon aria-hidden />
              Add your first block
            </Button>
          ) : null}
        </section>
      ) : (
        <BlocksTable
          blocks={blocks}
          canManage={canManage}
          onSubmit={(block) => setSelectedBlock(block)}
        />
      )}

      {canManage ? (
        <AddOrganizationBlockDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          organizationSlug={organizationSlug}
          onCreated={() => router.refresh()}
        />
      ) : null}
      {canManage && selectedBlock ? (
        <SubmitOrganizationBlockDialog
          open={selectedBlock !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedBlock(null)
          }}
          organizationSlug={organizationSlug}
          block={selectedBlock}
          onSubmitted={() => router.refresh()}
        />
      ) : null}
    </div>
  )
}
