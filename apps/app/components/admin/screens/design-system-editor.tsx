"use client"

import {
  useDesignSystemEditor,
  type DesignSystemEditorData,
} from "@/hooks/design-system/use-design-system-editor"
import {
  MetadataFields,
  SourceField,
} from "@/components/admin/design-system/editor-forms"
import {
  LifecycleActions,
  VersionHistory,
} from "@/components/admin/design-system/editor-lifecycle"
import { DesignSystemStaticPreview } from "@/components/admin/design-system/static-preview"

type EditorState = ReturnType<typeof useDesignSystemEditor>
type ReviewData = NonNullable<EditorState["review"]>

function getKindLabel(kind: EditorState["kind"]): string {
  return kind === "component" ? "Component" : "Section"
}

function getItemStatus(initial?: DesignSystemEditorData): string {
  if (initial?.item.currentVersion)
    return `Published v${initial.item.currentVersion}`
  return "Unpublished"
}

function getPreviewRevision(editor: EditorState): string {
  if (editor.dirty) return `Unsaved from r${editor.revision || "new"}`
  if (editor.itemId) return `Draft r${editor.revision}`
  return "New draft"
}

function ReviewSummary({ review }: { review: ReviewData }) {
  const decision = review.decision
    ? `Review decision: ${review.decision}.`
    : "Record a review decision before publishing."

  return (
    <p className="rounded-md border p-3 text-sm">
      Validated revision {review.revision}, digest{" "}
      <code className="break-all">{review.contentDigest}</code>. Saving any edit
      clears this validation. {decision}
    </p>
  )
}

function EditorSupplementaryPanels({
  review,
  initial,
  busy,
  onRollback,
}: {
  review: EditorState["review"]
  initial: DesignSystemEditorData | undefined
  busy: boolean
  onRollback: EditorState["rollback"]
}) {
  return (
    <>
      {review ? <ReviewSummary review={review} /> : null}
      {initial ? (
        <VersionHistory data={initial} busy={busy} onRollback={onRollback} />
      ) : null}
    </>
  )
}

function VisualPreviews({
  editor,
  source,
  revisionLabel,
  registryDependencies,
}: {
  editor: EditorState
  source: string
  revisionLabel: string
  registryDependencies: string[]
}) {
  const label = `${getKindLabel(editor.kind)} visual preview`

  return (
    <div className="grid min-w-0 gap-4">
      <DesignSystemStaticPreview
        source={source}
        label={label}
        revisionLabel={revisionLabel}
        profile="radix"
        registryDependencies={registryDependencies}
      />
      <DesignSystemStaticPreview
        source={source}
        label={label}
        revisionLabel={revisionLabel}
        profile="base-ui"
        registryDependencies={registryDependencies}
      />
    </div>
  )
}

export function DesignSystemEditor({
  initial,
  kind,
}: {
  initial?: DesignSystemEditorData
  kind?: "component" | "section"
}) {
  const editor = useDesignSystemEditor(initial, kind)
  if (!editor.value) return null
  const title = editor.value.metadata.title
  const source = editor.files[editor.activeFile]?.content ?? ""
  const status = getItemStatus(initial)
  const previewRevision = getPreviewRevision(editor)
  const kindLabel = getKindLabel(editor.kind)

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 inline-flex rounded-full border px-2.5 py-1 text-xs font-medium">
            {editor.value.registryItem.type} · {kindLabel}
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {editor.kind} · {editor.slug || "slug"} · {status}
            {editor.itemId
              ? ` · Draft revision ${editor.revision}`
              : " · New draft"}
            {editor.dirty ? " · Unsaved edits" : ""}
          </p>
        </div>
        <LifecycleActions
          busy={editor.busy}
          dirty={editor.dirty}
          review={editor.review}
          canUnpublish={initial?.item.currentVersion != null}
          isNew={!editor.itemId}
          onSave={editor.save}
          onValidate={editor.validate}
          onReview={editor.recordReview}
          onPublish={editor.publish}
          onUnpublish={editor.unpublish}
        />
      </header>

      <MetadataFields
        metadata={editor.value.metadata}
        slug={editor.slug}
        kind={editor.kind}
        locked={Boolean(editor.itemId)}
        onSlugChange={editor.setSlug}
        onChange={editor.updateMetadata}
      />

      <div className="grid min-w-0 gap-6 xl:grid-cols-2">
        <SourceField
          files={editor.files}
          activeFile={editor.activeFile}
          generatedJson={editor.generatedJson}
          locked={false}
          dirty={editor.dirty}
          onSourceChange={editor.editSource}
          onSelectFile={editor.setActiveFile}
          onUpdatePath={editor.updateFilePath}
          onUpdateType={editor.updateFileType}
          onUpdateTarget={editor.updateFileTarget}
          registryType={editor.value.registryItem.type}
          kind={editor.kind}
          registryDependencies={editor.value.registryItem.registryDependencies}
          onRegistryTypeChange={editor.updateRegistryType}
          onRegistryDependenciesChange={editor.updateRegistryDependencies}
          onAddFile={editor.addFile}
          onRemoveFile={editor.removeFile}
        />
        <div className="grid min-w-0 gap-4">
          <VisualPreviews
            editor={editor}
            source={source}
            revisionLabel={previewRevision}
            registryDependencies={
              editor.value.registryItem.registryDependencies
            }
          />
        </div>
      </div>

      <EditorSupplementaryPanels
        review={editor.review}
        initial={initial}
        busy={editor.busy}
        onRollback={editor.rollback}
      />
    </div>
  )
}
