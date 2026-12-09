"use client"

import Link from "next/link"
import { useState } from "react"
import { Input } from "@workspace/ui/components/input"
import { DesignSystemStaticPreview } from "@/components/admin/design-system/static-preview"
import type { DesignSystemDraftInputV1 } from "@workspace/contracts/v1"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

type Item = {
  id: string
  kind: "component" | "section"
  slug: string
  currentVersion: number | null
  draftRevision: number | null
  contentDigest: string | null
  metadata: { title: string; description: string } | null
  category: string | null
  registryItem: DesignSystemDraftInputV1["registryItem"] | null
  previewRevision: number | null
  reviewDecision?: "approved" | "rejected" | null
}

function matchesStatus(item: Item, status: string) {
  if (status === "all") return true
  if (status === "published") return item.currentVersion !== null
  if (status === "draft") return item.draftRevision !== null
  if (status === "approved") return item.reviewDecision === "approved"
  if (status === "rejected") return item.reviewDecision === "rejected"
  return item.currentVersion === null
}

function matchesItem(
  item: Item,
  filters: {
    query: string
    status: string
    kind: string
    category: string
  }
) {
  const text =
    `${item.slug} ${item.metadata?.title ?? ""} ${item.metadata?.description ?? ""}`.toLowerCase()
  const matchesKind = filters.kind === "all" || item.kind === filters.kind
  const matchesCategory =
    filters.category === "all" || item.category === filters.category
  return (
    matchesStatus(item, filters.status) &&
    matchesKind &&
    matchesCategory &&
    text.includes(filters.query)
  )
}

export function DesignSystemCatalogue({ items, kind }: { items: Item[]; kind: "component" | "section" }) {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("all")
  const [category, setCategory] = useState("all")
  const categories = [
    ...new Set(
      items
        .map((item) => item.category)
        .filter((value): value is string => value !== null)
    ),
  ].sort()
  const filtered = items.filter((item) =>
    matchesItem(item, { query: query.toLowerCase(), status, kind, category })
  )
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        <Input
          aria-label="Search design system"
          className="h-10 min-w-64 rounded-md border bg-background px-3 text-sm"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by title or slug"
        />
        <Select
          aria-label="Filter by category"
          value={category}
          onValueChange={setCategory}
        >
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((value) => (
              <SelectItem key={value} value={value}>
                {value}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          aria-label="Filter by status"
          value={status}
          onValueChange={setStatus}
        >
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="unpublished">Unpublished</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {filtered.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
            {filtered.map((item) => (
              <li className="min-w-0 overflow-hidden rounded-lg border" key={item.id}>
                <Link className="block p-4 hover:bg-muted/50" href={`/admin/design-system/${kind === "component" ? "components" : "sections"}/${item.id}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-medium">{item.metadata?.title ?? item.slug}</span>
                    <span className="rounded-full border px-2 py-0.5 text-xs">{item.kind === "component" ? "registry:ui" : "registry:block"}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{item.slug} · {item.category ?? "Uncategorized"}</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {item.reviewDecision ? `${item.reviewDecision === "approved" ? "Approved" : "Rejected"} · ` : ""}
                    {item.currentVersion ? `Published v${item.currentVersion}` : "Unpublished"}
                    {item.draftRevision ? ` · Draft r${item.draftRevision}` : ""}
                  </p>
                </Link>
                {item.registryItem?.files[0] && <DesignSystemStaticPreview compact label="Current visual" revisionLabel={item.previewRevision ? `Revision ${item.previewRevision}` : "Current version"} source={item.registryItem.files.find((file) => file.path.endsWith(".tsx"))?.content ?? item.registryItem.files[0].content} />}
              </li>
            ))}
        </ul>
      ) : (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          No design system items match these filters.
        </div>
      )}
    </section>
  )
}
