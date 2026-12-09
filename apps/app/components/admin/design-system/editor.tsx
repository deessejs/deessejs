"use client"

import {
  useDesignSystemEditor,
  type DesignSystemEditorData,
} from "@/hooks/design-system/use-design-system-editor"
import {
  CreateForm,
  MetadataFields,
  SourceField,
} from "@/components/admin/design-system/editor-forms"
import {
  LifecycleActions,
  PreviewPanel,
  VersionHistory,
} from "@/components/admin/design-system/editor-lifecycle"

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
          canUnpublish={initial?.item.currentVersion != null}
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
