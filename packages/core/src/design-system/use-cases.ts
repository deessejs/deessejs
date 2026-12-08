import {
  DesignSystemMetadataV1,
  DesignSystemRegistryItemV1,
  type DesignSystemDraftInputV1,
  type DesignSystemRegistryItemV1 as RegistryItem,
} from "@workspace/contracts/v1"
import {
  createDesignSystemDraft,
  getDesignSystemItem,
  getDesignSystemItemIdentity,
  getPublishedDesignSystemItem,
  isGlobalAdmin,
  listDesignSystemItems,
  listPublishedDesignSystemItems,
  publishDesignSystemDraft,
  rollbackDesignSystemPublication,
  saveDesignSystemDraft,
  unpublishDesignSystemItem,
} from "@workspace/database/queries/design-system"
import { CATALOGUE } from "@workspace/content/registry"
import { designSystemContentDigest, parseDesignSystemDraft } from "./manifest.js"

export type DesignSystemUseCaseErrorCode = "forbidden" | "not-found" | "conflict" | "bad-request"

export class DesignSystemUseCaseError extends Error {
  constructor(readonly code: DesignSystemUseCaseErrorCode, message?: string) {
    super(message ?? code)
    this.name = "DesignSystemUseCaseError"
  }
}

async function requireGlobalAdmin(actorId: string): Promise<void> {
  if (!await isGlobalAdmin(actorId)) throw new DesignSystemUseCaseError("forbidden")
}

function parseDraft(value: unknown): DesignSystemDraftInputV1 {
  try {
    return parseDesignSystemDraft(value)
  } catch (error) {
    throw new DesignSystemUseCaseError("bad-request", error instanceof Error ? error.message : "Invalid registry item.")
  }
}

function mapWriteStatus(status: "forbidden" | "not-found" | "stale-publication" | "stale-draft" | "version-not-found"): never {
  if (status === "forbidden") throw new DesignSystemUseCaseError("forbidden")
  if (status === "not-found" || status === "version-not-found") throw new DesignSystemUseCaseError("not-found")
  throw new DesignSystemUseCaseError("conflict", status === "stale-draft"
    ? "The draft changed. Validate and publish the current revision."
    : "The published version changed. Reload before continuing.")
}

export async function listAdminDesignSystemItems(actorId: string) {
  await requireGlobalAdmin(actorId)
  const rows = await listDesignSystemItems()
  return rows.map(({ item, draft }) => ({
    id: item.id,
    kind: item.kind,
    slug: item.slug,
    currentVersion: item.currentVersion,
    draftRevision: draft?.revision ?? null,
    contentDigest: draft?.contentDigest ?? null,
    metadata: draft ? DesignSystemMetadataV1.parse(JSON.parse(draft.metadata)) : null,
  }))
}

export async function getAdminDesignSystemItem(actorId: string, itemId: string) {
  await requireGlobalAdmin(actorId)
  const row = await getDesignSystemItem(itemId)
  if (!row) throw new DesignSystemUseCaseError("not-found")
  return {
    item: row.item,
    draft: row.draft ? {
      ...row.draft,
      metadata: DesignSystemMetadataV1.parse(JSON.parse(row.draft.metadata)),
      registryItem: DesignSystemRegistryItemV1.parse(JSON.parse(row.draft.registryItem)),
    } : null,
    versions: row.versions.map((version) => ({
      ...version,
      metadata: DesignSystemMetadataV1.parse(JSON.parse(version.metadata)),
      registryItem: DesignSystemRegistryItemV1.parse(JSON.parse(version.registryItem)),
    })),
    events: row.events,
  }
}

export async function createAdminDesignSystemDraft(actorId: string, value: unknown) {
  await requireGlobalAdmin(actorId)
  const draft = parseDraft(value)
  if (CATALOGUE.items.some((item) => item.name === draft.slug)) {
    throw new DesignSystemUseCaseError("conflict", "This slug is already used by the static registry catalogue.")
  }
  const contentDigest = designSystemContentDigest(draft)
  const result = await createDesignSystemDraft({
    actorId,
    requiredRole: "admin",
    kind: draft.kind,
    slug: draft.slug,
    metadata: JSON.stringify(draft.metadata),
    registryItem: JSON.stringify(draft.registryItem),
    contentDigest,
  })
  if (result.status === "forbidden") mapWriteStatus(result.status)
  if (result.status === "duplicate") throw new DesignSystemUseCaseError("conflict", "An item with this slug already exists.")
  return { id: result.item.id, kind: result.item.kind, slug: result.item.slug, revision: 1, contentDigest }
}

export async function saveAdminDesignSystemDraft(actorId: string, input: {
  itemId: string
  expectedRevision: number
  metadata: DesignSystemDraftInputV1["metadata"]
  registryItem: RegistryItem
}) {
  await requireGlobalAdmin(actorId)
  const identity = await getDesignSystemItemIdentity(input.itemId)
  if (!identity) throw new DesignSystemUseCaseError("not-found")
  const draft = parseDraft({
    kind: identity.kind,
    slug: identity.slug,
    metadata: input.metadata,
    registryItem: input.registryItem,
  })
  const contentDigest = designSystemContentDigest(draft)
  const result = await saveDesignSystemDraft({
    actorId,
    requiredRole: "admin",
    itemId: input.itemId,
    expectedRevision: input.expectedRevision,
    metadata: JSON.stringify(draft.metadata),
    registryItem: JSON.stringify(draft.registryItem),
    contentDigest,
  })
  if (result.status === "forbidden") mapWriteStatus(result.status)
  if (result.status === "stale") throw new DesignSystemUseCaseError("conflict", "The draft revision changed. Reload before saving.")
  return { itemId: input.itemId, revision: result.revision, contentDigest }
}

export async function publishAdminDesignSystemDraft(actorId: string, input: {
  itemId: string
  expectedRevision: number
  expectedCurrentVersion: number | null
  contentDigest: string
}) {
  await requireGlobalAdmin(actorId)
  const result = await publishDesignSystemDraft({ actorId, requiredRole: "admin", ...input })
  if (result.status !== "published") mapWriteStatus(result.status)
  return { itemId: result.itemId, version: result.version, contentDigest: result.contentDigest, publishedAt: result.publishedAt.toISOString() }
}

export async function rollbackAdminDesignSystemPublication(actorId: string, input: {
  itemId: string
  expectedCurrentVersion: number
  targetVersion: number
  reason: string
}) {
  await requireGlobalAdmin(actorId)
  const result = await rollbackDesignSystemPublication({ actorId, requiredRole: "admin", ...input })
  if (result.status !== "rolled-back") mapWriteStatus(result.status)
  return { itemId: result.itemId, currentVersion: result.currentVersion }
}

export async function unpublishAdminDesignSystemItem(actorId: string, input: {
  itemId: string
  expectedCurrentVersion: number
  reason: string
}) {
  await requireGlobalAdmin(actorId)
  const result = await unpublishDesignSystemItem({ actorId, requiredRole: "admin", ...input })
  if (result.status !== "unpublished") mapWriteStatus(result.status)
  return { itemId: result.itemId, unpublished: true }
}

export async function listPublishedRegistryItems(): Promise<RegistryItem[]> {
  return (await listPublishedDesignSystemItems()).map(({ registryItem }) =>
    DesignSystemRegistryItemV1.parse(JSON.parse(registryItem)))
}

export async function getPublishedRegistryItem(input: {
  kind: "component" | "section"
  slug: string
  version?: number
}): Promise<RegistryItem | null> {
  const row = await getPublishedDesignSystemItem(input)
  return row ? DesignSystemRegistryItemV1.parse(JSON.parse(row.registryItem)) : null
}
