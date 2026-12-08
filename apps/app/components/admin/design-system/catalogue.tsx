"use client"

import Link from "next/link"
import { useMemo, useState } from "react"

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

export function DesignSystemCatalogue({ items }: { items: Item[] }) {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("all")
  const [kind, setKind] = useState("all")
  const [category, setCategory] = useState("all")
  const categories = [...new Set(items.map((item) => item.category).filter((value): value is string => value !== null))].sort()
  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const text =
          `${item.slug} ${item.metadata?.title ?? ""} ${item.metadata?.description ?? ""}`.toLowerCase()
        const matchesStatus =
          status === "all" ||
          (status === "published"
            ? item.currentVersion !== null
            : status === "draft"
              ? item.draftRevision !== null
              : item.currentVersion === null)
        return matchesStatus && (kind === "all" || item.kind === kind) && (category === "all" || item.category === category) && text.includes(query.toLowerCase())
      }),
    [items, query, status]
  )
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        <input
          aria-label="Search design system"
          className="h-10 min-w-64 rounded-md border bg-background px-3 text-sm"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by title or slug"
        />
        <select
          aria-label="Filter by kind"
          className="h-10 rounded-md border bg-background px-3 text-sm"
          value={kind}
          onChange={(event) => setKind(event.target.value)}
        >
          <option value="all">All kinds</option>
          <option value="component">Components</option>
          <option value="section">Sections</option>
        </select>
        <select
          aria-label="Filter by category"
          className="h-10 rounded-md border bg-background px-3 text-sm"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="all">All categories</option>
          {categories.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <select
          aria-label="Filter by status"
          className="h-10 rounded-md border bg-background px-3 text-sm"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="unpublished">Unpublished</option>
        </select>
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
