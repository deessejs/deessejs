"use client"

import { Button } from "@workspace/ui/components/button"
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
  isNew,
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
  isNew: boolean
  onSave: () => void
  onValidate: () => void
  onReview: (decision: "approved" | "rejected") => void
  onPublish: () => void
  onUnpublish: () => void
}) {
  const approvalDisabledBase = busy || dirty || isNew
  const approvalDisabled = approvalDisabledBase || !review || review.decision === "approved"
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" disabled={busy} onClick={onSave}>
        Save draft
      </Button>
      <Button variant="outline" disabled={busy || dirty || isNew} onClick={onValidate}>
        Validate revision
      </Button>
      <Button
        variant="outline"
        disabled={approvalDisabled}
        onClick={() => onReview("approved")}
      >
        Approve revision
      </Button>
      <Button
        variant="outline"
        disabled={busy || dirty || isNew || !review}
        onClick={() => onReview("rejected")}
      >
        Reject revision
      </Button>
      <Button
        disabled={busy || dirty || isNew || review?.decision !== "approved"}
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
