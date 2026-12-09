"use client"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import type { DesignSystemDraftInputV1 } from "@workspace/contracts/v1"
import { SourceCodeEditor } from "@/components/admin/design-system/source-code-editor"

type Kind = "component" | "section"
type Metadata = DesignSystemDraftInputV1["metadata"]

export function MetadataFields({
  metadata,
  slug,
  kind,
  locked,
  onSlugChange,
  onChange,
}: {
  metadata: Metadata
  slug: string
  kind: Kind
  locked: boolean
  onSlugChange: (slug: string) => void
  onChange: <K extends keyof Metadata>(key: K, value: Metadata[K]) => void
}) {
  return (
    <section className="grid gap-4 rounded-lg border p-4 md:grid-cols-2">
      <div className="flex items-center gap-2 text-sm md:col-span-2">
        <span className="font-medium">Registry type</span>
        <span className="rounded-full border px-2 py-0.5">{kind === "component" ? "registry:ui" : "registry:block"}</span>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        Title
        <Input
          value={metadata.title}
          onChange={(event) => onChange("title", event.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Slug
        <Input
          value={slug}
          readOnly={locked}
          onChange={(event) => onSlugChange(event.target.value.toLowerCase().replace(/\s+/g, "-"))}
          placeholder="my-component"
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
  files,
  activeFile,
  generatedJson,
  locked,
  dirty,
  onSourceChange,
  onSelectFile,
  onUpdatePath,
  onUpdateType,
  onAddFile,
  onRemoveFile,
}: {
  files: DesignSystemDraftInputV1["registryItem"]["files"]
  activeFile: number
  generatedJson: string
  locked: boolean
  dirty: boolean
  onSourceChange: (source: string) => void
  onSelectFile: (index: number) => void
  onUpdatePath: (path: string) => void
  onUpdateType: (type: DesignSystemDraftInputV1["registryItem"]["files"][number]["type"]) => void
  onAddFile: () => void
  onRemoveFile: () => void
}) {
  const file = files[activeFile]
  return (
    <section className="space-y-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold">Source files</h2>
          <p className="text-sm text-muted-foreground">TypeScript source is kept as an inert shadcn install payload. This dashboard never executes it.</p>
        </div>
        <Button type="button" variant="outline" disabled={locked} onClick={onAddFile}>Add file</Button>
      </div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Registry source files">
        {files.map((entry, index) => <button key={entry.path} type="button" role="tab" aria-selected={activeFile === index} className="rounded-md border px-3 py-1.5 text-xs" onClick={() => onSelectFile(index)}>{entry.path}</button>)}
      </div>
      {file && <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_12rem_auto]">
        <label className="flex flex-col gap-1 text-sm">Path<Input value={file.path} readOnly={locked} onChange={(event) => onUpdatePath(event.target.value)} /></label>
        <label className="flex flex-col gap-1 text-sm">File type<select aria-label="Source file type" className="h-10 rounded-md border bg-background px-3 text-sm" value={file.type} onChange={(event) => onUpdateType(event.target.value as DesignSystemDraftInputV1["registryItem"]["files"][number]["type"])}><option value="registry:ui">registry:ui</option><option value="registry:component">registry:component</option><option value="registry:lib">registry:lib</option><option value="registry:hook">registry:hook</option><option value="registry:file">registry:file</option></select></label>
        <Button type="button" variant="outline" disabled={locked || files.length <= 1} onClick={onRemoveFile}>Remove file</Button>
      </div>}
      {file && <SourceCodeEditor source={file.content} onChange={onSourceChange} />}
      <p className="text-sm text-muted-foreground">{dirty ? "Unsaved changes" : "Saved revision"}</p>
      <div className="space-y-2 border-t pt-4">
        <div className="flex items-center justify-between gap-3">
          <div><h3 className="font-medium">Generated shadcn registry JSON</h3><p className="text-sm text-muted-foreground">Read-only install manifest. Copy it for inspection; edit metadata and source above.</p></div>
          <Button type="button" variant="outline" onClick={() => navigator.clipboard.writeText(generatedJson)}>Copy JSON</Button>
        </div>
        <pre className="max-h-96 overflow-auto rounded-md border bg-muted p-4 text-xs"><code>{generatedJson}</code></pre>
      </div>
    </section>
  )
}
