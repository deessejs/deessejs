"use client"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Textarea } from "@workspace/ui/components/textarea"
import type { DesignSystemDraftInputV1 } from "@workspace/contracts/v1"
import { SourceCodeEditor } from "@/components/admin/design-system/source-code-editor"

type Kind = "component" | "section"
type Metadata = DesignSystemDraftInputV1["metadata"]
type RegistryType = DesignSystemDraftInputV1["registryItem"]["type"]
type SourceTreeNode = { name: string; fileIndex?: number; children: SourceTreeNode[] }

function buildSourceTree(files: DesignSystemDraftInputV1["registryItem"]["files"]): SourceTreeNode[] {
  const root: SourceTreeNode = { name: "", children: [] }
  for (const [fileIndex, file] of files.entries()) {
    let children = root.children
    const segments = file.path.split("/")
    for (const [index, name] of segments.entries()) {
      let node = children.find((entry) => entry.name === name)
      if (!node) {
        node = { name, children: [] }
        children.push(node)
      }
      if (index === segments.length - 1) node.fileIndex = fileIndex
      children = node.children
    }
  }
  const sort = (nodes: SourceTreeNode[]) => {
    nodes.sort((a, b) => {
      const aIsFile = a.fileIndex !== undefined
      const bIsFile = b.fileIndex !== undefined
      return Number(aIsFile) - Number(bIsFile) || a.name.localeCompare(b.name)
    })
    nodes.forEach((node) => sort(node.children))
  }
  sort(root.children)
  return root.children
}

function SourceTree({
  nodes,
  files,
  activeFile,
  onSelectFile,
}: {
  nodes: SourceTreeNode[]
  files: DesignSystemDraftInputV1["registryItem"]["files"]
  activeFile: number
  onSelectFile: (index: number) => void
}) {
  return <ul className="space-y-1">{nodes.map((node) => (
    <li key={node.name}>
      {node.fileIndex !== undefined ? (
        <Button type="button" aria-current={activeFile === node.fileIndex ? "true" : undefined} variant={activeFile === node.fileIndex ? "secondary" : "ghost"} size="sm" className="max-w-full justify-start overflow-hidden text-ellipsis" onClick={() => { if (node.fileIndex !== undefined) onSelectFile(node.fileIndex) }}>
          {files[node.fileIndex]?.path.split("/").at(-1)}
        </Button>
      ) : <span className="px-2 text-sm font-medium">{node.name}/</span>}
      {node.children.length > 0 && <div className="ml-3 border-l pl-2"><SourceTree nodes={node.children} files={files} activeFile={activeFile} onSelectFile={onSelectFile} /></div>}
    </li>
  ))}</ul>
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
  onUpdateTarget,
  registryType,
  kind,
  registryDependencies,
  onRegistryTypeChange,
  onRegistryDependenciesChange,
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
  onUpdateTarget: (target: string) => void
  registryType: RegistryType
  kind: Kind
  registryDependencies: string[]
  onRegistryTypeChange: (type: RegistryType) => void
  onRegistryDependenciesChange: (dependencies: string[]) => void
  onAddFile: () => void
  onRemoveFile: () => void
}) {
  const file = files[activeFile]
  const tree = buildSourceTree(files)
  return (
    <section className="min-w-0 space-y-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold">Source files</h2>
          <p className="text-sm text-muted-foreground">TypeScript source is kept as an inert shadcn install payload. This dashboard never executes it.</p>
        </div>
        <Button type="button" variant="outline" disabled={locked} onClick={onAddFile}>Add file</Button>
      </div>
      <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(10rem,0.7fr)_minmax(0,1.3fr)]">
        <nav className="min-w-0 rounded-md border p-2" aria-label="Registry source file tree">
          <SourceTree nodes={tree} files={files} activeFile={activeFile} onSelectFile={onSelectFile} />
        </nav>
        <div className="min-w-0 space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">Manifest item type
              <Select value={registryType} onValueChange={(type) => onRegistryTypeChange(type as RegistryType)}>
                <SelectTrigger aria-label="Manifest item type"><SelectValue /></SelectTrigger>
                <SelectContent>{kind === "component" ? <><SelectItem value="registry:ui">registry:ui primitive</SelectItem><SelectItem value="registry:component">registry:component composition</SelectItem></> : <SelectItem value="registry:block">registry:block section</SelectItem>}</SelectContent>
              </Select>
            </label>
            <label className="flex flex-col gap-1 text-sm">Registry dependencies, comma separated
              <Input value={registryDependencies.join(", ")} onChange={(event) => onRegistryDependenciesChange(event.target.value.split(",").map((dependency) => dependency.trim()).filter(Boolean))} placeholder="button or pinned item URL" />
            </label>
          </div>
          {file && <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_12rem_12rem_auto]">
            <label className="flex flex-col gap-1 text-sm">Path<Input value={file.path} readOnly={locked} onChange={(event) => onUpdatePath(event.target.value)} /></label>
            <label className="flex flex-col gap-1 text-sm">File type<Select value={file.type} onValueChange={(type) => onUpdateType(type as DesignSystemDraftInputV1["registryItem"]["files"][number]["type"])}><SelectTrigger aria-label="Source file type"><SelectValue /></SelectTrigger><SelectContent>{["registry:ui", "registry:component", "registry:lib", "registry:hook", "registry:file", "registry:page", "registry:block", "registry:theme", "registry:style", "registry:base", "registry:item"].map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}</SelectContent></Select></label>
            <label className="flex flex-col gap-1 text-sm">Target<Input value={file.target ?? ""} readOnly={locked} onChange={(event) => onUpdateTarget(event.target.value)} placeholder="@ui/example.tsx" /></label>
            <Button type="button" variant="outline" disabled={locked || files.length <= 1} onClick={onRemoveFile}>Remove file</Button>
          </div>}
          {file && <SourceCodeEditor source={file.content} onChange={onSourceChange} />}
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{dirty ? "Unsaved changes" : "Saved revision"}</p>
      <div className="space-y-2 border-t pt-4">
        <div className="flex items-center justify-between gap-3">
          <div><h3 className="font-medium">Generated shadcn registry JSON</h3><p className="text-sm text-muted-foreground">Read-only install manifest. Copy it for inspection; edit metadata and source above.</p></div>
          <Button type="button" variant="outline" onClick={() => navigator.clipboard.writeText(generatedJson)}>Copy JSON</Button>
        </div>
        <pre className="max-h-96 max-w-full min-w-0 overflow-auto rounded-md border bg-muted p-4 text-xs"><code>{generatedJson}</code></pre>
      </div>
    </section>
  )
}
