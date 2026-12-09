"use client"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import type { DesignSystemDraftInputV1 } from "@workspace/contracts/v1"

type Kind = "component" | "section"
type Metadata = DesignSystemDraftInputV1["metadata"]

export function CreateForm({
  kind,
  slug,
  busy,
  onKindChange,
  onSlugChange,
  onCreate,
}: {
  kind: Kind
  slug: string
  busy: boolean
  onKindChange: (kind: Kind) => void
  onSlugChange: (slug: string) => void
  onCreate: () => void
}) {
  return (
    <section className="flex flex-wrap items-end gap-3 rounded-lg border p-4">
      <label className="flex flex-col gap-1 text-sm">
        Kind
        <Select
          value={kind}
          onValueChange={(next) =>
            onKindChange(next === "section" ? "section" : "component")
          }
        >
          <SelectTrigger aria-label="Kind" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="component">Component</SelectItem>
            <SelectItem value="section">Section</SelectItem>
          </SelectContent>
        </Select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Slug
        <Input
          value={slug}
          onChange={(event) => onSlugChange(event.target.value)}
          placeholder="my-component"
        />
      </label>
      <Button
        disabled={busy || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)}
        onClick={onCreate}
      >
        Create draft
      </Button>
    </section>
  )
}

export function MetadataFields({
  metadata,
  onChange,
}: {
  metadata: Metadata
  onChange: <K extends keyof Metadata>(key: K, value: Metadata[K]) => void
}) {
  return (
    <section className="grid gap-4 rounded-lg border p-4 md:grid-cols-2">
      <label className="flex flex-col gap-1 text-sm">
        Title
        <Input
          value={metadata.title}
          onChange={(event) => onChange("title", event.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Category
        <Input
          value={metadata.category}
          onChange={(event) => onChange("category", event.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Tags, comma separated
        <Input
          value={metadata.tags.join(", ")}
          onChange={(event) =>
            onChange(
              "tags",
              event.target.value
                .split(",")
                .map((tag) => tag.trim())
                .filter(Boolean)
            )
          }
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Category order
        <Input
          type="number"
          min={0}
          value={metadata.sortOrder}
          onChange={(event) =>
            onChange("sortOrder", Number(event.target.value))
          }
        />
      </label>
      <label className="flex flex-col gap-1 text-sm md:col-span-2">
        Description
        <Textarea
          className="min-h-20"
          value={metadata.description}
          onChange={(event) => onChange("description", event.target.value)}
        />
      </label>
    </section>
  )
}

export function SourceField({
  source,
  dirty,
  onChange,
}: {
  source: string
  dirty: boolean
  onChange: (source: string) => void
}) {
  return (
    <label className="flex flex-col gap-2 text-sm font-medium">
      Registry manifest and source files
      <span className="font-normal text-muted-foreground">
        TSX and CSS are stored as inert shadcn install source. DeesseJS never
        compiles or executes them.
      </span>
      <Textarea
        spellCheck={false}
        className="min-h-[28rem] font-mono text-xs"
        value={source}
        onChange={(event) => onChange(event.target.value)}
      />
      <span className="font-normal text-muted-foreground">
        {dirty ? "Unsaved changes" : "Saved revision"}
      </span>
    </label>
  )
}
