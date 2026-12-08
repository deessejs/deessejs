"use client"

import { useState } from "react"
import { toast } from "sonner"
import { DesignSystemRegistryItemV1, type DesignSystemDraftInputV1 } from "@workspace/contracts/v1"
import { client } from "@/lib/client"

type DraftValue = DesignSystemDraftInputV1
type Existing = {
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

function template(kind: "component" | "section", slug: string): DraftValue {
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
            content: `export function ${title.replaceAll(" ", "")}() {\n  return <div>${title}</div>\n}\n`,
          },
        ]
      : [
          {
            path: `components/sections/${slug}.tsx`,
            type: "registry:component" as const,
            content: `export function ${title.replaceAll(" ", "")}() {\n  return <section>${title}</section>\n}\n`,
          },
          {
            path: `components/sections/${slug}.stories.tsx`,
            type: "registry:file" as const,
            content: `export const sectionName = ${JSON.stringify(title)}\n`,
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

export function DesignSystemEditor({ initial }: { initial?: Existing }) {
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
  const [review, setReview] = useState<{
    revision: number
    contentDigest: string
    decision?: "approved" | "rejected"
  } | null>(null)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [source, setSource] = useState(
    value ? JSON.stringify(value.registryItem, null, 2) : ""
  )
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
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
  const parseSource = () => {
    if (!value) throw new Error("Create the draft first.")
    const sourceItem = DesignSystemRegistryItemV1.parse(JSON.parse(source))
    const registryItem = {
      ...sourceItem,
      title: value.metadata.title,
      description: value.metadata.description,
      categories: [value.metadata.category, ...value.metadata.tags],
    }
    return { ...value, registryItem }
  }
  const create = () =>
    mutate(async () => {
      const draft = template(kind, slug)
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
      const validated = await client.rpc.admin.designSystem.validate({
        itemId,
        expectedRevision: revision,
      })
      setReview({
        revision: validated.revision,
        contentDigest: validated.contentDigest,
      })
      toast.success(
        "Current draft passed validation and is ready for publication review"
      )
    })
  const publish = () =>
    mutate(async () => {
      if (dirty || review?.decision !== "approved" || review.revision !== revision)
        throw new Error(
          "Save, validate, and approve the current draft revision before publishing."
        )
      const confirmed = window.confirm(
        `Publish ${slug} as the next immutable version?`
      )
      if (!confirmed) return
      await client.rpc.admin.designSystem.publish({
        itemId,
        expectedRevision: revision,
        expectedCurrentVersion: initial?.item.currentVersion ?? null,
        contentDigest: review.contentDigest,
      })
      window.location.reload()
    })
  const recordReview = (decision: "approved" | "rejected") =>
    mutate(async () => {
      if (dirty || !review || review.revision !== revision)
        throw new Error("Validate the saved revision before reviewing it.")
      const comment = window.prompt(
        decision === "approved" ? "Optional review note" : "Reason for rejection"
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
      toast.success(decision === "approved" ? "Revision approved" : "Revision rejected")
    })
  const uploadPreview = (file: File) =>
    mutate(async () => {
      if (!itemId) throw new Error("Create the draft before uploading a preview.")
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
      setValue((old) => old ? { ...old, previewImageObjectId: upload.objectId } : old)
      setPreviewUrl(URL.createObjectURL(file))
      setReview(null)
      setDirty(true)
      toast.success("Preview uploaded. Save the draft to bind it to this revision.")
    })
  const loadSavedPreview = () =>
    mutate(async () => {
      const link = await client.rpc.admin.designSystem.previewLink({ itemId, expectedRevision: revision })
      setPreviewUrl(link.previewUrl)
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

  return (
    <div className="flex flex-col gap-6">
      {!itemId && (
        <section className="flex flex-wrap items-end gap-3 rounded-lg border p-4">
          <label className="flex flex-col gap-1 text-sm">
            Kind
            <select
              className="h-10 rounded-md border bg-background px-3"
              value={kind}
              onChange={(event) =>
                setKind(
                  event.target.value === "section" ? "section" : "component"
                )
              }
            >
              <option value="component">Component</option>
              <option value="section">Section</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Slug
            <input
              className="h-10 rounded-md border bg-background px-3"
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              placeholder="my-component"
            />
          </label>
          <button
            disabled={busy || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)}
            className="h-10 rounded-md bg-primary px-4 text-sm text-primary-foreground disabled:opacity-50"
            onClick={create}
          >
            Create draft
          </button>
        </section>
      )}
      {itemId && (
        <>
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {initial?.draft?.metadata.title ??
                  value?.metadata.title ??
                  slug}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {kind} · {slug} ·{" "}
                {initial?.item.currentVersion
                  ? `Published v${initial.item.currentVersion}`
                  : "Unpublished"}{" "}
                · Draft revision {revision}
                {dirty ? " · Unsaved edits" : ""}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                disabled={busy}
                className="rounded-md border px-3 py-2 text-sm"
                onClick={save}
              >
                Save draft
              </button>
              <button
                disabled={busy || dirty}
                className="rounded-md border px-3 py-2 text-sm"
                onClick={validate}
              >
                Validate revision
              </button>
              <button
                disabled={busy || dirty || !review || review.decision === "approved"}
                className="rounded-md border px-3 py-2 text-sm disabled:opacity-50"
                onClick={() => recordReview("approved")}
              >
                Approve revision
              </button>
              <button
                disabled={busy || dirty || !review}
                className="rounded-md border px-3 py-2 text-sm disabled:opacity-50"
                onClick={() => recordReview("rejected")}
              >
                Reject revision
              </button>
              <button
                disabled={busy || dirty || review?.decision !== "approved"}
                className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50"
                onClick={publish}
              >
                Publish
              </button>
              {initial?.item.currentVersion && (
                <button
                  disabled={busy}
                  className="rounded-md border px-3 py-2 text-sm"
                  onClick={unpublish}
                >
                  Unpublish
                </button>
              )}
            </div>
          </header>
          <section className="grid gap-4 rounded-lg border p-4 md:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              Title
              <input
                className="h-10 rounded-md border bg-background px-3"
                value={
                  value?.metadata.title ?? initial?.draft?.metadata.title ?? ""
                }
                onChange={(event) => {
                  setValue((old) =>
                    old
                      ? {
                          ...old,
                          metadata: {
                            ...old.metadata,
                            title: event.target.value,
                          },
                        }
                      : old
                  )
                  setDirty(true)
                  setReview(null)
                }}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Category
              <input
                className="h-10 rounded-md border bg-background px-3"
                value={
                  value?.metadata.category ??
                  initial?.draft?.metadata.category ??
                  ""
                }
                onChange={(event) => {
                  setValue((old) =>
                    old
                      ? {
                          ...old,
                          metadata: {
                            ...old.metadata,
                            category: event.target.value,
                          },
                        }
                      : old
                  )
                  setDirty(true)
                  setReview(null)
                }}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Tags, comma separated
              <input
                className="h-10 rounded-md border bg-background px-3"
                value={(value?.metadata.tags ?? initial?.draft?.metadata.tags ?? []).join(", ")}
                onChange={(event) => {
                  const tags = event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean)
                  setValue((old) => old ? { ...old, metadata: { ...old.metadata, tags } } : old)
                  setDirty(true)
                  setReview(null)
                }}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Category order
              <input
                type="number"
                min={0}
                className="h-10 rounded-md border bg-background px-3"
                value={value?.metadata.sortOrder ?? initial?.draft?.metadata.sortOrder ?? 0}
                onChange={(event) => {
                  setValue((old) => old ? { ...old, metadata: { ...old.metadata, sortOrder: Number(event.target.value) } } : old)
                  setDirty(true)
                  setReview(null)
                }}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm md:col-span-2">
              Description
              <textarea
                className="min-h-20 rounded-md border bg-background p-3"
                value={
                  value?.metadata.description ??
                  initial?.draft?.metadata.description ??
                  ""
                }
                onChange={(event) => {
                  setValue((old) =>
                    old
                      ? {
                          ...old,
                          metadata: {
                            ...old.metadata,
                            description: event.target.value,
                          },
                        }
                      : old
                  )
                  setDirty(true)
                  setReview(null)
                }}
              />
            </label>
          </section>
          <label className="flex flex-col gap-2 text-sm font-medium">
            Registry source JSON{" "}
            <span className="font-normal text-muted-foreground">
              TSX is stored as inert text and is never compiled or executed by
              this site.
            </span>
            <textarea
              spellCheck={false}
              className="min-h-[28rem] rounded-md border bg-background p-3 font-mono text-xs"
              value={source}
              onChange={(event) => {
                setSource(event.target.value)
                setReview(null)
                setDirty(true)
              }}
            />
          </label>
          <section className="rounded-lg border p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">Static preview image</h2>
                <p className="text-sm text-muted-foreground">JPEG, PNG, or WebP. The image is normalized to WebP and stays private until publication.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="cursor-pointer rounded-md border px-3 py-2 text-sm">
                  Upload image
                  <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadPreview(file); event.currentTarget.value = "" }} />
                </label>
                {value?.previewImageObjectId && !previewUrl && <button className="rounded-md border px-3 py-2 text-sm" disabled={busy} onClick={loadSavedPreview}>Load saved preview</button>}
              </div>
            </div>
            {previewUrl ? <img className="mt-4 max-h-[28rem] w-full rounded-md border object-contain" src={previewUrl} alt={`Static preview for ${slug}`} /> : <p className="mt-4 text-sm text-muted-foreground">No preview loaded. Validation requires a saved image.</p>}
          </section>
          {review && (
            <p className="rounded-md border p-3 text-sm">
              Validated revision {review.revision}, digest{" "}
              <code>{review.contentDigest}</code>. Saving any edit clears this
              validation. {review.decision ? `Review decision: ${review.decision}.` : "Record a review decision before publishing."}
            </p>
          )}
          <section className="rounded-lg border p-4">
            <h2 className="mb-3 text-lg font-semibold">Version history</h2>
            {initial?.versions.length ? (
              <ul className="space-y-2">
                {initial.versions.map((version) => (
                  <li
                    className="flex items-center justify-between gap-3 text-sm"
                    key={version.version}
                  >
                    <span>
                      Version {version.version} · {version.metadata.title}
                    </span>
                    {initial.item.currentVersion &&
                      version.version !== initial.item.currentVersion && (
                        <button
                          className="rounded-md border px-3 py-1.5"
                          disabled={busy}
                          onClick={() => rollback(version.version)}
                        >
                          Roll back
                        </button>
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
        </>
      )}
    </div>
  )
}
