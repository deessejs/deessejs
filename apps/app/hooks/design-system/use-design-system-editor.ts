"use client"

import { useState } from "react"
import { toast } from "sonner"
import {
  DesignSystemRegistryItemV1,
  type DesignSystemDraftInputV1,
} from "@workspace/contracts/v1"
import { client } from "@/lib/client"

type DraftValue = DesignSystemDraftInputV1
function suggestedSourcePath(path: string, slug: string) {
  return `${path.slice(0, path.lastIndexOf("/") + 1)}${slug}.tsx`
}

export type DesignSystemEditorData = {
  item: {
    id: string
    kind: "component" | "section"
    slug: string
    currentVersion: number | null
  }
  draft: {
    revision: number
    contentDigest: string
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
  reviews: Array<{
    revision: number
    contentDigest: string
    decision: "approved" | "rejected"
    comment: string | null
    reviewedAt: string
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
            content: `export function ${title.replaceAll(" ", "")}() {\n  return <section className="rounded-xl border p-8"><h2 className="text-2xl font-semibold">${title}</h2><p className="mt-3 text-muted-foreground">Describe this section.</p></section>\n}\n`,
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

export function useDesignSystemEditor(
  initial?: DesignSystemEditorData,
  initialKind: "component" | "section" = "component"
) {
  const [kind, setKind] = useState<"component" | "section">(
    initial?.item.kind ?? initialKind
  )
  const [slug, setSlug] = useState(initial?.item.slug ?? "")
  const [slugEdited, setSlugEdited] = useState(Boolean(initial?.item.id))
  const [value, setValue] = useState<DraftValue | null>(
    initial?.draft
      ? {
          kind: initial.item.kind,
          slug: initial.item.slug,
          metadata: initial.draft.metadata,
          registryItem: initial.draft.registryItem,
          previewImageObjectId: initial.draft.previewImageObjectId,
        }
      : createTemplate(initial?.item.kind ?? initialKind, "new-item")
  )
  const [itemId, setItemId] = useState(initial?.item.id ?? "")
  const [revision, setRevision] = useState(initial?.draft?.revision ?? 0)
  const [review, setReview] = useState<ReviewState>(() => {
    const revision = initial?.draft?.revision
    const digest = initial?.draft?.contentDigest
    if (!revision || !digest) return null
    const prior = initial.reviews.find((entry) => entry.revision === revision && entry.contentDigest === digest)
    return prior ? { revision, contentDigest: digest, decision: prior.decision } : null
  })
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [activeFile, setActiveFile] = useState(0)
  const source = value?.registryItem.files[activeFile]?.content ?? ""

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
  const currentDraft = () => {
    if (!value) throw new Error("Complete the form before saving.")
    return {
      ...value,
      registryItem: DesignSystemRegistryItemV1.parse({
        ...value.registryItem,
        name: slug,
        files: !itemId && value.registryItem.files.length === 1
          ? value.registryItem.files.map((file) => ({
              ...file,
              path: suggestedSourcePath(file.path, slug),
            }))
          : value.registryItem.files,
        title: value.metadata.title,
        description: value.metadata.description,
        categories: [value.metadata.category, ...value.metadata.tags],
      }),
    }
  }
  const save = () =>
    mutate(async () => {
      if (!itemId) {
        const draft = currentDraft()
        const result = await client.rpc.admin.designSystem.create(draft)
        setItemId(result.id)
        setRevision(result.revision)
        setDirty(false)
        toast.success("Draft saved")
        return
      }
      const draft = currentDraft()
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
      const collection = kind === "component" ? "components" : "sections"
      window.location.assign(`/admin/design-system/${collection}/${itemId}`)
    })
  const editSource = (next: string) => {
    setValue((old) => old
      ? { ...old, registryItem: {
          ...old.registryItem,
          files: old.registryItem.files.map((file, index) => index === activeFile ? { ...file, content: next } : file),
        } }
      : old)
    setReview(null)
    setDirty(true)
  }
  const changeSlug = (nextSlug: string) => {
    setSlugEdited(true)
    setSlug(nextSlug)
    setValue((old) => old
      ? {
          ...old,
          slug: nextSlug,
          registryItem: {
            ...old.registryItem,
            name: nextSlug,
            files: !itemId && old.registryItem.files.length === 1
              ? old.registryItem.files.map((file) => ({ ...file, path: suggestedSourcePath(file.path, nextSlug) }))
              : old.registryItem.files,
          },
        }
      : old)
    setDirty(true)
    setReview(null)
  }
  const updateFilePath = (path: string) => {
    setValue((old) => old
      ? { ...old, registryItem: { ...old.registryItem, files: old.registryItem.files.map((file, index) => index === activeFile ? { ...file, path } : file) } }
      : old)
    setDirty(true)
    setReview(null)
  }
  const updateFileType = (type: DraftValue["registryItem"]["files"][number]["type"]) => {
    setValue((old) => old
      ? { ...old, registryItem: { ...old.registryItem, files: old.registryItem.files.map((file, index) => index === activeFile ? { ...file, type } : file) } }
      : old)
    setDirty(true)
    setReview(null)
  }
  const updateRegistryType = (type: DraftValue["registryItem"]["type"]) => {
    if (!value || kind !== "component") return
    setValue((old) => old
      ? { ...old, registryItem: { ...old.registryItem, type } }
      : old)
    setDirty(true)
    setReview(null)
  }
  const updateRegistryDependencies = (registryDependencies: string[]) => {
    setValue((old) => old
      ? { ...old, registryItem: { ...old.registryItem, registryDependencies } }
      : old)
    setDirty(true)
    setReview(null)
  }
  const updateFileTarget = (target: string) => {
    setValue((old) => old
      ? { ...old, registryItem: { ...old.registryItem, files: old.registryItem.files.map((file, index) => {
          if (index !== activeFile) return file
          const nextFile = { ...file }
          if (target) nextFile.target = target
          else delete nextFile.target
          return nextFile
        }) } }
      : old)
    setDirty(true)
    setReview(null)
  }
  const addFile = () => {
    if (!value) return
    let fileNumber = value.registryItem.files.length + 1
    let path = `components/${kind === "component" ? "ui" : "sections"}/new-file-${fileNumber}.tsx`
    while (value.registryItem.files.some((entry) => entry.path === path)) {
      fileNumber += 1
      path = `components/${kind === "component" ? "ui" : "sections"}/new-file-${fileNumber}.tsx`
    }
    const file = {
      path,
      type: kind === "component" ? value.registryItem.type === "registry:component" ? "registry:component" as const : "registry:ui" as const : "registry:component" as const,
      target: kind === "component" && value.registryItem.type === "registry:ui" ? `@ui/new-file-${fileNumber}.tsx` : `@components/new-file-${fileNumber}.tsx`,
      content: "export function NewFile() {\n  return <div className=\"rounded-md border p-4\">New file</div>\n}\n",
    }
    setActiveFile(value.registryItem.files.length)
    setValue({ ...value, registryItem: { ...value.registryItem, files: [...value.registryItem.files, file] } })
    setDirty(true)
    setReview(null)
  }
  const removeFile = () => {
    if (!value || value.registryItem.files.length <= 1) return
    const files = value.registryItem.files.filter((_, index) => index !== activeFile)
    setActiveFile(Math.max(0, activeFile - 1))
    setValue({ ...value, registryItem: { ...value.registryItem, files } })
    setDirty(true)
    setReview(null)
  }
  const updateMetadata = <K extends keyof DraftValue["metadata"]>(
    key: K,
    next: DraftValue["metadata"][K]
  ) => {
    if (!value) return
    const metadata = { ...value.metadata, [key]: next }
    const titleSuggestsSlug = key === "title" && !itemId && !slugEdited
    const nextSlug = titleSuggestsSlug ? String(next).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : value.slug
    if (titleSuggestsSlug) setSlug(nextSlug)
    setValue({
      ...value,
      slug: nextSlug,
      metadata,
      registryItem: {
        ...value.registryItem,
        name: nextSlug,
        title: metadata.title,
        description: metadata.description,
        categories: [metadata.category, ...metadata.tags],
        files: titleSuggestsSlug && value.registryItem.files.length === 1
          ? value.registryItem.files.map((file) => ({ ...file, path: suggestedSourcePath(file.path, nextSlug) }))
          : value.registryItem.files,
      },
    })
    setDirty(true)
    setReview(null)
  }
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

  return {
    kind,
    setKind,
    slug,
    setSlug: changeSlug,
    value,
    itemId,
    revision,
    review,
    dirty,
    busy,
    source,
    files: value?.registryItem.files ?? [],
    activeFile,
    setActiveFile,
    generatedJson: value ? JSON.stringify({ ...value.registryItem, name: slug, title: value.metadata.title, description: value.metadata.description, categories: [value.metadata.category, ...value.metadata.tags] }, null, 2) : "",
    save,
    validate,
    recordReview,
    publish,
    rollback,
    unpublish,
    updateMetadata,
    editSource,
    updateFilePath,
    updateFileType,
    updateRegistryType,
    updateRegistryDependencies,
    updateFileTarget,
    addFile,
    removeFile,
  }
}
