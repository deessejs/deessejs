"use client"

import Link from "next/link"
import { useState } from "react"
import { Input } from "@workspace/ui/components/input"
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
}

function matchesStatus(item: Item, status: string) {
  if (status === "all") return true
  if (status === "published") return item.currentVersion !== null
  if (status === "draft") return item.draftRevision !== null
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

export function DesignSystemCatalogue({ items }: { items: Item[] }) {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("all")
  const [kind, setKind] = useState("all")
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
          aria-label="Filter by kind"
          value={kind}
          onValueChange={setKind}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All kinds" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All kinds</SelectItem>
            <SelectItem value="component">Components</SelectItem>
            <SelectItem value="section">Sections</SelectItem>
          </SelectContent>
        </Select>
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
            <SelectItem value="unpublished">Unpublished</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {filtered.length ? (
        <div className="overflow-hidden rounded-lg border">
          <ul className="divide-y">
            {filtered.map((item) => (
              <li key={item.id}>
                <Link
                  className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-muted/50"
                  href={`/admin/design-system/${item.id}`}
                >
                  <span>
                    <span className="font-medium">
                      {item.metadata?.title ?? item.slug}
                    </span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {item.kind} · {item.slug}
                    </span>
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {item.currentVersion
                      ? `Published v${item.currentVersion}`
                      : "Unpublished"}
                    {item.draftRevision
                      ? ` · Draft r${item.draftRevision}`
                      : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          No design system items match these filters.
        </div>
      )}
    </section>
  )
}
