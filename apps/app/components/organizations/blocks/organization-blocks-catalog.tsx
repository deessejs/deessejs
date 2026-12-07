"use client"

import { useContext, useState } from "react"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { SearchIcon } from "lucide-react"
import { OrganizationBlockActionsContext } from "./organization-block-interactions"
import { OrganizationBlocksTable } from "./organization-blocks-table"
import type { OrganizationBlock } from "./organization-block-types"

export function OrganizationBlocksCatalog({
  blocks,
}: {
  blocks: OrganizationBlock[]
}) {
  const actions = useContext(OrganizationBlockActionsContext)
  if (!actions) {
    throw new Error("OrganizationBlocksCatalog requires its interactions provider")
  }
  const { canManage, openSubmit } = actions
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
          onSubmit={openSubmit}
        />
      )}
    </div>
  )
}
