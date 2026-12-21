"use client"

import Link from "next/link"
import { useState } from "react"
import type { RouterClient } from "@orpc/server"
import type { appRouter } from "@workspace/api/router"
import { Badge } from "@workspace/ui/components/badge"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { SearchIcon } from "lucide-react"

type OfficialBlock = Awaited<
  ReturnType<RouterClient<typeof appRouter>["admin"]["blocks"]["listOfficial"]>
>["blocks"][number]

export function AdminOfficialBlocksCatalog({
  blocks,
}: {
  blocks: OfficialBlock[]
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
            aria-label="Search official blocks"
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
          No official blocks match your search.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full caption-bottom text-sm">
            <caption className="sr-only">Official Blocks catalog</caption>
            <thead className="border-b bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th scope="col" className="h-11 px-4 font-medium">Block</th>
                <th scope="col" className="h-11 px-4 font-medium">Category</th>
                <th scope="col" className="h-11 px-4 font-medium">Pinned revision</th>
                <th scope="col" className="h-11 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((block) => (
                <tr key={block.id}>
                  <td className="max-w-md px-4 py-3">
                    <p className="font-medium">{block.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {block.slug} · {block.repositoryUrl}
                    </p>
                    {block.description ? (
                      <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                        {block.description}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 capitalize">{block.category}</td>
                  <td className="px-4 py-3">
                    <Link
                      className="font-mono text-xs underline-offset-4 hover:underline"
                      href={`${block.repositoryUrl}/tree/${block.sourceCommit}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {block.sourceCommit.slice(0, 12)}
                    </Link>
                  </td>
                  <td className="px-4 py-3"><Badge>Official</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
