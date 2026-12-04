"use client"

import { useState } from "react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@workspace/ui/components/input-group"
import { SearchIcon } from "lucide-react"
import type { OrganizationBlock } from "./organization-block-types.js"

export function BlocksTable({
  blocks,
  canManage,
  onSubmit,
}: {
  blocks: OrganizationBlock[]
  canManage: boolean
  onSubmit: (block: OrganizationBlock) => void
}) {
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
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full caption-bottom text-sm">
            <caption className="sr-only">
              Blocks managed by this organization
            </caption>
            <thead className="border-b bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th scope="col" className="h-11 px-4 font-medium">
                  Block
                </th>
                <th scope="col" className="h-11 px-4 font-medium">
                  Category
                </th>
                <th scope="col" className="h-11 px-4 font-medium">
                  Revision
                </th>
                <th scope="col" className="h-11 px-4 font-medium">
                  Publication
                </th>
                {canManage ? (
                  <th scope="col" className="h-11 px-4 font-medium">
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((block) => (
                <tr key={block.id}>
                  <td className="max-w-sm px-4 py-3">
                    <div className="font-medium">{block.name}</div>
                    <div className="mt-1 truncate text-xs text-muted-foreground">
                      {block.slug} · {block.repositoryUrl}
                    </div>
                    {block.description ? (
                      <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                        {block.description}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 capitalize">{block.category}</td>
                  <td className="px-4 py-3">
                    <code className="font-mono text-xs text-muted-foreground">
                      {block.sourceCommit.slice(0, 7)}
                    </code>
                  </td>
                  <td className="min-w-48 px-4 py-3">
                    <PublicationState block={block} />
                  </td>
                  {canManage ? (
                    <td className="px-4 py-3">
                      {block.reviewStatus === "pending" ? (
                        <span className="text-sm text-muted-foreground">
                          Under review
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onSubmit(block)}
                        >
                          {block.publicationState === "current"
                            ? "Submit update"
                            : "Submit revision"}
                        </Button>
                      )}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function PublicationState({ block }: { block: OrganizationBlock }) {
  return (
    <div className="flex flex-col items-start gap-1.5">
      <div className="flex flex-wrap gap-2">
        {block.publicationState === "current" ? <Badge>Published</Badge> : null}
        {block.reviewStatus === "pending" ? (
          <Badge variant="secondary">In review</Badge>
        ) : null}
        {block.reviewStatus === "rejected" ? (
          <Badge variant="destructive">Changes requested</Badge>
        ) : null}
        {block.publicationState === "superseded" ? (
          <Badge variant="outline">Previous revision</Badge>
        ) : null}
        {block.reviewStatus === "draft" ? (
          <Badge variant="outline">Private</Badge>
        ) : null}
      </div>
      {block.reviewStatus === "rejected" && block.reviewReason ? (
        <p className="max-w-64 text-xs text-muted-foreground">
          {block.reviewReason}
        </p>
      ) : null}
    </div>
  )
}
