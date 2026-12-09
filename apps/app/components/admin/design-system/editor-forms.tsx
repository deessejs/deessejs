"use client"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import type { DesignSystemDraftInputV1 } from "@workspace/contracts/v1"

type Kind = "component" | "section"
type Metadata = DesignSystemDraftInputV1["metadata"]

const TOKEN = /(\/\/[^\n]*|\b(?:export|function|return|const|let|import|from|type|interface|default)\b|<\/?[A-Za-z][A-Za-z0-9-]*|\bclassName\b|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b\d+\b)/g

function highlightedSource(source: string) {
  const parts: Array<{ value: string; kind: string; start: number }> = []
  let offset = 0
  for (const match of source.matchAll(TOKEN)) {
    const index = match.index ?? 0
    if (index > offset) parts.push({ value: source.slice(offset, index), kind: "plain", start: offset })
    const value = match[0]
    const kind = value.startsWith("//")
      ? "comment"
      : value.startsWith("<")
        ? "tag"
        : value.startsWith('"') || value.startsWith("'")
          ? "string"
          : /^(export|function|return|const|let|import|from|type|interface|default)$/.test(value)
            ? "keyword"
            : "number"
    parts.push({ value, kind, start: index })
    offset = index + value.length
  }
  if (offset < source.length) parts.push({ value: source.slice(offset), kind: "plain", start: offset })
  return parts
}

export function SourceCodeEditor({
  source,
  onChange,
}: {
  source: string
  onChange: (source: string) => void
}) {
  const parts = highlightedSource(source)
  return (
    <div className="relative h-[28rem] overflow-hidden rounded-md border bg-zinc-950 text-xs leading-5 text-zinc-100">
      <pre aria-hidden className="pointer-events-none absolute inset-0 m-0 overflow-auto p-4 font-mono"><code>{parts.map((part) => <span className={part.kind === "comment" ? "text-zinc-500" : part.kind === "tag" ? "text-sky-300" : part.kind === "string" ? "text-emerald-300" : part.kind === "keyword" ? "text-violet-300" : part.kind === "number" ? "text-amber-300" : undefined} key={`${part.kind}:${part.value}:${part.start}`}>{part.value}</span>)}{"\n"}</code></pre>
      <Textarea
        aria-label="TypeScript source editor"
        spellCheck={false}
        wrap="off"
        className="absolute inset-0 h-full resize-none overflow-auto border-0 bg-transparent p-4 font-mono text-xs leading-5 text-transparent caret-white selection:bg-sky-500/30 focus-visible:ring-0"
        value={source}
        onChange={(event) => onChange(event.target.value)}
        onScroll={(event) => {
          const overlay = event.currentTarget.previousElementSibling
          if (overlay instanceof HTMLElement) {
            overlay.scrollTop = event.currentTarget.scrollTop
            overlay.scrollLeft = event.currentTarget.scrollLeft
          }
        }}
      />
    </div>
  )
}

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
