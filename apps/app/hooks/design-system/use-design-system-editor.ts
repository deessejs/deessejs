"use client"

import { useState } from "react"
import { toast } from "sonner"
import {
  DesignSystemRegistryItemV1,
  type DesignSystemDraftInputV1,
} from "@workspace/contracts/v1"
import { client } from "@/lib/client"
import { usePreviewObjectUrl } from "@/hooks/design-system/use-preview-object-url"

type DraftValue = DesignSystemDraftInputV1
export type DesignSystemEditorData = {
  item: {
    id: string
    kind: "component" | "section"
    slug: string
    currentVersion: number | null
  }
  draft: {
    revision: number
    metadata: DraftValue["metadata"]
    registryItem: DraftValue["registryItem"]
    previewImageObjectId: string | null
  } | null
  versions: Array<{
    version: number
    contentDigest: string
    metadata: DraftValue["metadata"]
  }>
  events: Array<{
    eventType: string
    occurredAt: string
    reason: string | null
  }>
}

type ReviewState = {
  revision: number
  contentDigest: string
  decision?: "approved" | "rejected"
} | null

function createTemplate(
  kind: "component" | "section",
  slug: string
): DraftValue {
  const title = slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
  const metadata = {
    title,
    description: "",
    category: kind === "component" ? "components" : "sections",
    tags: [] as string[],
    sortOrder: 0,
  }
  const files =
    kind === "component"
      ? [
          {
            path: `components/ui/${slug}.tsx`,
            type: "registry:ui" as const,
            content: `export function ${title.replaceAll(" ", "")}() {\n  return <button type="button" className="rounded-md bg-primary px-4 py-2 text-primary-foreground">${title}</button>\n}\n`,
          },
        ]
      : [
          {
            path: `components/sections/${slug}.tsx`,
            type: "registry:component" as const,
            content: `import { ${title.replaceAll(" ", "")}Action } from "@/components/sections/${slug}-action"\n\nexport function ${title.replaceAll(" ", "")}() {\n  return <section className="rounded-xl border p-8"><h2>${title}</h2><${title.replaceAll(" ", "")}Action /></section>\n}\n`,
          },
          {
            path: `components/sections/${slug}-action.tsx`,
            type: "registry:component" as const,
            content: `export function ${title.replaceAll(" ", "")}Action() {\n  return <a className="underline" href="#details">Explore ${title}</a>\n}\n`,
          },
        ]
  return {
    kind,
    slug,
    metadata,
    registryItem: {
      $schema: "https://ui.shadcn.com/schema/registry-item.json",
      name: slug,
      type: kind === "component" ? "registry:ui" : "registry:block",
      title,
      description: "",
      dependencies: [],
      registryDependencies: [],
      categories: [metadata.category],
      files,
    },
    previewImageObjectId: null,
  }
}

export function useDesignSystemEditor(initial?: DesignSystemEditorData) {
  const [kind, setKind] = useState<"component" | "section">(
    initial?.item.kind ?? "component"
  )
  const [slug, setSlug] = useState(initial?.item.slug ?? "")
  const [value, setValue] = useState<DraftValue | null>(
    initial?.draft
      ? {
          kind: initial.item.kind,
          slug: initial.item.slug,
          metadata: initial.draft.metadata,
          registryItem: initial.draft.registryItem,
          previewImageObjectId: initial.draft.previewImageObjectId,
        }
      : null
  )
  const [itemId, setItemId] = useState(initial?.item.id ?? "")
  const [revision, setRevision] = useState(initial?.draft?.revision ?? 0)
  const [review, setReview] = useState<ReviewState>(null)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [source, setSource] = useState(
    value ? JSON.stringify(value.registryItem, null, 2) : ""
  )
  const [savedPreviewUrl, setSavedPreviewUrl] = useState<string | null>(null)
  const previewObjectUrl = usePreviewObjectUrl()
  const previewUrl = previewObjectUrl.url ?? savedPreviewUrl

  const mutate = async (operation: () => Promise<void>) => {
    setBusy(true)
    try {
      await operation()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Request failed")
    } finally {
      setBusy(false)
    }
  }
  const updateMetadata = <K extends keyof DraftValue["metadata"]>(
    key: K,
    next: DraftValue["metadata"][K]
  ) => {
    setValue((old) =>
      old ? { ...old, metadata: { ...old.metadata, [key]: next } } : old
    )
    setDirty(true)
    setReview(null)
  }
  const parseSource = () => {
    if (!value) throw new Error("Create the draft first.")
    const sourceItem = DesignSystemRegistryItemV1.parse(JSON.parse(source))
    return {
      ...value,
      registryItem: {
        ...sourceItem,
        title: value.metadata.title,
        description: value.metadata.description,
        categories: [value.metadata.category, ...value.metadata.tags],
      },
    }
  }
  const create = () =>
    mutate(async () => {
      const draft = createTemplate(kind, slug)
      const result = await client.rpc.admin.designSystem.create(draft)
      setItemId(result.id)
      setRevision(result.revision)
      setValue(draft)
      setSource(JSON.stringify(draft.registryItem, null, 2))
      setDirty(false)
      toast.success("Draft created")
    })
  const save = () =>
    mutate(async () => {
      const draft = parseSource()
      const result = await client.rpc.admin.designSystem.save({
        itemId,
        expectedRevision: revision,
        metadata: draft.metadata,
        registryItem: draft.registryItem,
        previewImageObjectId: draft.previewImageObjectId,
      })
      setRevision(result.revision)
      setReview(null)
      setValue(draft)
      setSource(JSON.stringify(draft.registryItem, null, 2))
      setDirty(false)
      toast.success(`Saved draft revision ${result.revision}`)
    })
  const validate = () =>
    mutate(async () => {
      if (dirty)
        throw new Error("Save your edits before validating this revision.")
      const result = await client.rpc.admin.designSystem.validate({
        itemId,
        expectedRevision: revision,
      })
      setReview({
        revision: result.revision,
        contentDigest: result.contentDigest,
      })
      toast.success("Current draft passed validation")
    })
  const recordReview = (decision: "approved" | "rejected") =>
    mutate(async () => {
      if (dirty || !review || review.revision !== revision)
        throw new Error("Validate the saved revision before reviewing it.")
      const comment = window.prompt(
        decision === "approved"
          ? "Optional review note"
          : "Reason for rejection"
      )
      if (comment === null) return
      if (decision === "rejected" && !comment.trim())
        throw new Error("A rejection reason is required.")
      await client.rpc.admin.designSystem.review({
        itemId,
        expectedRevision: review.revision,
        contentDigest: review.contentDigest,
        decision,
        comment: comment.trim() || null,
      })
      setReview({ ...review, decision })
      toast.success(
        decision === "approved" ? "Revision approved" : "Revision rejected"
      )
    })
  const publish = () =>
    mutate(async () => {
      if (
        dirty ||
        review?.decision !== "approved" ||
        review.revision !== revision
      )
        throw new Error(
          "Save, validate, and approve the current draft revision before publishing."
        )
      if (!window.confirm(`Publish ${slug} as the next immutable version?`))
        return
      await client.rpc.admin.designSystem.publish({
        itemId,
        expectedRevision: revision,
        expectedCurrentVersion: initial?.item.currentVersion ?? null,
        contentDigest: review.contentDigest,
      })
      window.location.reload()
    })
  const uploadPreview = (file: File) =>
    mutate(async () => {
      if (!itemId)
        throw new Error("Create the draft before uploading a preview.")
      const upload = await client.rpc.admin.designSystem.createImageUpload({
        itemId,
        contentType: file.type as "image/jpeg" | "image/png" | "image/webp",
        byteSize: file.size,
      })
      const response = await fetch(upload.uploadUrl, {
        method: "PUT",
        headers: upload.requiredHeaders,
        body: file,
      })
      if (!response.ok) throw new Error("The preview image upload failed.")
      await client.rpc.admin.designSystem.completeImageUpload({
        itemId,
        uploadId: upload.uploadId,
        objectId: upload.objectId,
      })
      setValue((old) =>
        old ? { ...old, previewImageObjectId: upload.objectId } : old
      )
      previewObjectUrl.setFile(file)
      setSavedPreviewUrl(null)
      setReview(null)
      setDirty(true)
      toast.success(
        "Preview uploaded. Save the draft to bind it to this revision."
      )
    })
  const loadSavedPreview = () =>
    mutate(async () => {
      const result = await client.rpc.admin.designSystem.previewLink({
        itemId,
        expectedRevision: revision,
      })
      previewObjectUrl.clear()
      setSavedPreviewUrl(result.previewUrl)
    })
  const rollback = (targetVersion: number) =>
    mutate(async () => {
      const reason = window.prompt(
        `Confirm rollback to version ${targetVersion}. Enter a reason.`
      )
      if (!reason?.trim()) return
      await client.rpc.admin.designSystem.rollback({
        itemId,
        expectedCurrentVersion: initial?.item.currentVersion ?? 0,
        targetVersion,
        reason,
      })
      window.location.reload()
    })
  const unpublish = () =>
    mutate(async () => {
      const reason = window.prompt(
        "Confirm unpublishing this item. Enter a reason."
      )
      if (!reason?.trim()) return
      await client.rpc.admin.designSystem.unpublish({
        itemId,
        expectedCurrentVersion: initial?.item.currentVersion ?? 0,
        reason,
      })
      window.location.reload()
    })

  const editSource = (next: string) => {
    setSource(next)
    setReview(null)
    setDirty(true)
  }

  return {
    kind,
    setKind,
    slug,
    setSlug,
    value,
    itemId,
    revision,
    review,
    dirty,
    busy,
    source,
    previewUrl,
    create,
    save,
    validate,
    recordReview,
    publish,
    uploadPreview,
    loadSavedPreview,
    rollback,
    unpublish,
    updateMetadata,
    editSource,
  }
}
