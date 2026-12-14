"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { SearchIcon } from "lucide-react"
import { useOrganization } from "@/hooks/workspace/use-organization"
import { SubmitOrganizationBlockDialog } from "@/components/organizations/blocks/submit-organization-block-dialog"
import { OrganizationBlocksTable } from "@/components/organizations/blocks/organization-blocks-table"
import type { OrganizationBlock } from "@/components/organizations/blocks/organization-block-types"
import { submitOrganizationBlock } from "@/lib/organization-block-calls"

export function OrganizationBlocksCatalog({
  blocks,
}: {
  blocks: OrganizationBlock[]
}) {
  const { slug, role } = useOrganization()
  const canManage = hasManagingRole(role)
  const router = useRouter()
  const [selectedBlock, setSelectedBlock] = useState<OrganizationBlock | null>(
    null
  )
  const [query, setQuery] = useState("")
  const needle = query.trim().toLocaleLowerCase()
  const filtered = needle
    ? blocks.filter((block) =>
        [block.name, block.slug, block.category, block.repositoryUrl]
          .join(" ")
          .toLocaleLowerCase()
          .includes(needle)
      )
    : blocks

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <InputGroup className="w-full sm:max-w-sm">
          <InputGroupAddon>
            <SearchIcon aria-hidden />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Search organization blocks"
            placeholder="Search blocks"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </InputGroup>
        <p className="text-sm text-muted-foreground">
          {blocks.length} {blocks.length === 1 ? "block" : "blocks"}
        </p>
      </div>
      {filtered.length === 0 ? (
        <p className="rounded-lg border px-6 py-12 text-center text-sm text-muted-foreground">
          No blocks match your search.
        </p>
      ) : (
        <OrganizationBlocksTable
          blocks={filtered}
          canManage={canManage}
          onSubmit={setSelectedBlock}
        />
      )}
      {selectedBlock ? (
        <SubmitOrganizationBlockDialog
          open
          onOpenChange={(open) => !open && setSelectedBlock(null)}
          block={selectedBlock}
          onSubmit={(ref) =>
            submitOrganizationBlock(slug, selectedBlock.id, ref)
          }
          onSubmitted={() => router.refresh()}
        />
      ) : null}
    </div>
  )
}
