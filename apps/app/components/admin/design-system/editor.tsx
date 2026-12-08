"use client"

import Image from "next/image"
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
import {
  useDesignSystemEditor,
  type DesignSystemEditorData,
} from "@/hooks/design-system/use-design-system-editor"
import type { DesignSystemDraftInputV1 } from "@workspace/contracts/v1"

type Kind = "component" | "section"
type Metadata = DesignSystemDraftInputV1["metadata"]
type Review = {
  revision: number
  contentDigest: string
  decision?: "approved" | "rejected"
} | null

type CreateFormProps = {
  kind: Kind
  slug: string
  busy: boolean
  onKindChange: (kind: Kind) => void
  onSlugChange: (slug: string) => void
  onCreate: () => void
}

function CreateForm({
  kind,
  slug,
  busy,
  onKindChange,
  onSlugChange,
  onCreate,
}: CreateFormProps) {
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

function MetadataFields({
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

function SourceField({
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

function PreviewPanel({
  slug,
  previewImageObjectId,
  previewUrl,
  busy,
  onUpload,
  onLoad,
}: {
  slug: string
  previewImageObjectId: string | null
  previewUrl: string | null
  busy: boolean
  onUpload: (file: File) => Promise<void>
  onLoad: () => void
}) {
  return (
    <section className="rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Static preview image</h2>
          <p className="text-sm text-muted-foreground">
            JPEG, PNG, or WebP. The image is normalized to WebP and remains
            private until publication.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex flex-col gap-1 text-sm">
            Upload image
            <Input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Upload static preview image"
              disabled={busy}
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) onUpload(file).catch(() => undefined)
                event.currentTarget.value = ""
              }}
            />
          </label>
          {previewImageObjectId && !previewUrl && (
            <Button variant="outline" disabled={busy} onClick={onLoad}>
              Load saved preview
            </Button>
          )}
        </div>
      </div>
      {previewUrl ? (
        <Image
          src={previewUrl}
          alt={`Static preview for ${slug}`}
          width={1200}
          height={675}
          unoptimized
          className="mt-4 max-h-[28rem] w-full rounded-md border object-contain"
        />
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          No preview loaded. Validation requires a saved image.
        </p>
      )}
    </section>
  )
}

function LifecycleActions({
  busy,
  dirty,
  review,
  canUnpublish,
  onSave,
  onValidate,
  onReview,
  onPublish,
  onUnpublish,
}: {
  busy: boolean
  dirty: boolean
  review: Review
  canUnpublish: boolean
  onSave: () => void
  onValidate: () => void
  onReview: (decision: "approved" | "rejected") => void
  onPublish: () => void
  onUnpublish: () => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" disabled={busy} onClick={onSave}>
        Save draft
      </Button>
      <Button variant="outline" disabled={busy || dirty} onClick={onValidate}>
        Validate revision
      </Button>
      <Button
        variant="outline"
        disabled={busy || dirty || !review || review.decision === "approved"}
        onClick={() => onReview("approved")}
      >
        Approve revision
      </Button>
      <Button
        variant="outline"
        disabled={busy || dirty || !review}
        onClick={() => onReview("rejected")}
      >
        Reject revision
      </Button>
      <Button
        disabled={busy || dirty || review?.decision !== "approved"}
        onClick={onPublish}
      >
        Publish
      </Button>
      {canUnpublish && (
        <Button variant="outline" disabled={busy} onClick={onUnpublish}>
          Unpublish
        </Button>
      )}
    </div>
  )
}

function VersionHistory({
  data,
  busy,
  onRollback,
}: {
  data: DesignSystemEditorData
  busy: boolean
  onRollback: (version: number) => void
}) {
  return (
    <section className="rounded-lg border p-4">
      <h2 className="mb-3 text-lg font-semibold">Version history</h2>
      {data.versions.length ? (
        <ul className="space-y-2">
          {data.versions.map((version) => (
            <li
              className="flex items-center justify-between gap-3 text-sm"
              key={version.version}
            >
              <span>
                Version {version.version} · {version.metadata.title}
              </span>
              {data.item.currentVersion &&
                version.version !== data.item.currentVersion && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => onRollback(version.version)}
                  >
                    Roll back
                  </Button>
                )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          No published versions yet.
        </p>
      )}
    </section>
  )
}

export function DesignSystemEditor({
  initial,
}: {
  initial?: DesignSystemEditorData
}) {
  const editor = useDesignSystemEditor(initial)
  if (!editor.itemId) {
    return (
      <CreateForm
        kind={editor.kind}
        slug={editor.slug}
        busy={editor.busy}
        onKindChange={editor.setKind}
        onSlugChange={editor.setSlug}
        onCreate={editor.create}
      />
    )
  }
  if (!editor.value) return null

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {editor.value.metadata.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {editor.kind} · {editor.slug} ·{" "}
            {initial?.item.currentVersion
              ? `Published v${initial.item.currentVersion}`
              : "Unpublished"}{" "}
            · Draft revision {editor.revision}
            {editor.dirty ? " · Unsaved edits" : ""}
          </p>
        </div>
        <LifecycleActions
          busy={editor.busy}
          dirty={editor.dirty}
          review={editor.review}
          canUnpublish={
            initial?.item.currentVersion !== null &&
            initial?.item.currentVersion !== undefined
          }
          onSave={editor.save}
          onValidate={editor.validate}
          onReview={editor.recordReview}
          onPublish={editor.publish}
          onUnpublish={editor.unpublish}
        />
      </header>
      <MetadataFields
        metadata={editor.value.metadata}
        onChange={editor.updateMetadata}
      />
      <SourceField
        source={editor.source}
        dirty={editor.dirty}
        onChange={editor.editSource}
      />
      <PreviewPanel
        slug={editor.slug}
        previewImageObjectId={editor.value.previewImageObjectId}
        previewUrl={editor.previewUrl}
        busy={editor.busy}
        onUpload={editor.uploadPreview}
        onLoad={editor.loadSavedPreview}
      />
      {editor.review && (
        <p className="rounded-md border p-3 text-sm">
          Validated revision {editor.review.revision}, digest{" "}
          <code>{editor.review.contentDigest}</code>. Saving an edit clears this
          validation.{" "}
          {editor.review.decision
            ? `Review decision: ${editor.review.decision}.`
            : "Record a review decision before publishing."}
        </p>
      )}
      {initial && (
        <VersionHistory
          data={initial}
          busy={editor.busy}
          onRollback={editor.rollback}
        />
      )}
    </div>
  )
}
