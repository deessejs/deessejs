"use client"

import Image from "next/image"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import type { DesignSystemEditorData } from "@/hooks/design-system/use-design-system-editor"

type Review = {
  revision: number
  contentDigest: string
  decision?: "approved" | "rejected"
} | null

export function LifecycleActions({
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

export function PreviewPanel({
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

export function VersionHistory({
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
