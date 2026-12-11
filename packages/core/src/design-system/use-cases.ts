import {
  DesignSystemMetadataV1,
  DesignSystemRegistryItemV1,
  type DesignSystemDraftInputV1,
  type DesignSystemRegistryItemV1 as RegistryItem,
} from "@workspace/contracts/v1"
import {
  createDesignSystemDraft,
  createDesignSystemReview,
  getDesignSystemItem,
  getDesignSystemItemIdentity,
  getPublishedDesignSystemItem,
  getDesignSystemImageObject,
  getPublishedDesignSystemImage,
  listPublishedDesignSystemEntries as listPublishedDesignSystemEntryRows,
  isGlobalAdmin,
  listDesignSystemItems,
  listPublishedDesignSystemItems,
  publishDesignSystemDraft,
  rollbackDesignSystemPublication,
  saveDesignSystemDraft,
  unpublishDesignSystemItem,
} from "@workspace/database/queries/design-system/items"
import { CATALOGUE, ITEMS } from "@workspace/content/registry"
import { RESERVED_DESIGN_SYSTEM_SLUGS } from "@workspace/content/registry/reserved-design-system-slugs"
import {
  designSystemContentDigest,
  parseFirstPartyRegistryDependency,
  parseDesignSystemDraft,
} from "./manifest.js"
import {
  createFailureDescriptor,
  DesignSystemAccessDeniedError,
  DesignSystemConflictError,
  DesignSystemInputInvalidError,
  DesignSystemNotFoundError,
} from "../errors/index.js"

export type DesignSystemUseCaseErrorCode =
  | "forbidden"
  | "not-found"
  | "conflict"
  | "bad-request"

export function DesignSystemUseCaseError(
  code: DesignSystemUseCaseErrorCode,
  message?: string,
) {
  const category = code === "forbidden" ? "forbidden"
    : code === "not-found" ? "not-found"
      : code === "conflict" ? "conflict" : "bad-request"
  const failure = createFailureDescriptor({
    id: `design-system.${code}`,
    category,
    safeMessage: message ?? code,
  })
  const fields = { failure, domain: "domain" as const, family: "design-system" as const }
  if (code === "forbidden") return DesignSystemAccessDeniedError({ ...fields, code: "DESIGN_SYSTEM_ACCESS_DENIED" })
  if (code === "not-found") return DesignSystemNotFoundError({ ...fields, code: "DESIGN_SYSTEM_NOT_FOUND" })
  if (code === "conflict") return DesignSystemConflictError({ ...fields, code: "DESIGN_SYSTEM_CONFLICT" })
  return DesignSystemInputInvalidError({ ...fields, code: "DESIGN_SYSTEM_INPUT_INVALID" })
}

async function requireGlobalAdmin(actorId: string): Promise<void> {
  if (!(await isGlobalAdmin(actorId)))
    throw DesignSystemUseCaseError("forbidden")
}

function parseDraft(value: unknown): DesignSystemDraftInputV1 {
  try {
    return parseDesignSystemDraft(value)
  } catch (error) {
    throw DesignSystemUseCaseError(
      "bad-request",
      error instanceof Error ? error.message : "Invalid registry item."
    )
  }
}

type RegistryDependencyGraph = {
  visited: Set<string>
  active: string[]
  targets: Set<string>
}

async function validateRegistryDependencyGraph(root: RegistryItem): Promise<void> {
  await visitRegistryDependency(root, "draft", 0, {
    visited: new Set(),
    active: [],
    targets: new Set(),
  })
}

async function visitRegistryDependency(
  item: RegistryItem,
  key: string,
  depth: number,
  graph: RegistryDependencyGraph,
): Promise<void> {
  assertDependencyCycle(key, graph.active)
  if (graph.visited.has(key)) return
  assertDependencyBounds(depth, graph.visited.size)
  graph.visited.add(key)
  graph.active.push(key)
  try {
    addDependencyTargets(item, graph.targets)
    const addresses = item.registryDependencies
      .filter((dependency) => dependency !== "button")
      .map(parseDependencyAddress)
    for (const address of addresses) {
      const dependencyItem = await getPublishedRegistryItem(address)
      if (!dependencyItem) {
        throw DesignSystemUseCaseError("bad-request", `Published registry dependency ${address.key} was not found.`)
      }
      assertDependencyKind(dependencyItem, address.kind, address.key)
      await visitRegistryDependency(dependencyItem, address.key, depth + 1, graph)
    }
  } finally {
    graph.active.pop()
  }
}

function assertDependencyCycle(key: string, active: string[]): void {
  if (active.includes(key)) {
    throw DesignSystemUseCaseError("bad-request", `Registry dependency cycle: ${[...active, key].join(" -> ")}.`)
  }
}

function assertDependencyBounds(depth: number, visitedCount: number): void {
  if (depth > 8) throw DesignSystemUseCaseError("bad-request", "Registry dependencies cannot exceed eight items of depth.")
  if (visitedCount >= 64) throw DesignSystemUseCaseError("bad-request", "Registry dependencies cannot exceed 64 unique items.")
}

function addDependencyTargets(item: RegistryItem, targets: Set<string>): void {
  for (const file of item.files) {
    if (!file.target) continue
    const target = file.target.normalize("NFC")
    if (targets.has(target)) {
      throw DesignSystemUseCaseError("bad-request", `Registry dependency target collision at ${target}.`)
    }
    targets.add(target)
  }
}

function parseDependencyAddress(value: string): ReturnType<typeof parseFirstPartyRegistryDependency> {
  try {
    return parseFirstPartyRegistryDependency(value)
  } catch (error) {
    throw DesignSystemUseCaseError("bad-request", error instanceof Error ? error.message : "Invalid registry dependency.")
  }
}

function assertDependencyKind(item: RegistryItem, expected: "component" | "section", key: string): void {
  const actual = item.type === "registry:block" ? "section" : "component"
  if (actual !== expected) {
    throw DesignSystemUseCaseError("bad-request", `Published registry dependency ${key} has a kind mismatch.`)
  }
}

function mapWriteStatus(
  status:
    | "forbidden"
    | "not-found"
    | "stale-publication"
    | "stale-draft"
    | "version-not-found"
    | "not-reviewed"
): never {
  if (status === "forbidden") throw DesignSystemUseCaseError("forbidden")
  if (status === "not-found" || status === "version-not-found")
    throw DesignSystemUseCaseError("not-found")
  throw DesignSystemUseCaseError(
    "conflict",
    status === "stale-draft"
      ? "The draft changed. Validate and publish the current revision."
      : status === "not-reviewed"
        ? "The exact draft revision and digest need an approved review before publishing."
        : "The published version changed. Reload before continuing."
  )
}

export async function listAdminDesignSystemItems(actorId: string) {
  await requireGlobalAdmin(actorId)
  const rows = await listDesignSystemItems()
  return Promise.all(rows.map(async ({ item, draft, current }) => {
    const sourceMetadata = draft?.metadata ?? current?.metadata ?? null
    const sourceRegistryItem = draft?.registryItem ?? current?.registryItem ?? null
    const metadata = sourceMetadata
      ? DesignSystemMetadataV1.parse(JSON.parse(sourceMetadata))
      : null
    const history = draft ? await getDesignSystemItem(item.id) : null
    const reviewDecision = draft
      ? history?.reviews.find((review) =>
          review.revision === draft.revision && review.contentDigest === draft.contentDigest
        )?.decision ?? null
      : null
    return {
    id: item.id,
    kind: item.kind,
    slug: item.slug,
    currentVersion: item.currentVersion,
    draftRevision: draft?.revision ?? null,
    contentDigest: draft?.contentDigest ?? null,
    metadata,
    registryItem: sourceRegistryItem
      ? DesignSystemRegistryItemV1.parse(JSON.parse(sourceRegistryItem))
      : null,
    category: metadata?.category ?? null,
    previewRevision: draft?.revision ?? item.currentVersion,
    previewDigest: draft?.contentDigest ?? current?.contentDigest ?? null,
    reviewDecision,
  }
  }))
}

export async function getAdminDesignSystemItem(
  actorId: string,
  itemId: string
) {
  await requireGlobalAdmin(actorId)
  const row = await getDesignSystemItem(itemId)
  if (!row) throw DesignSystemUseCaseError("not-found")
  return {
    item: row.item,
    draft: row.draft
      ? {
          ...row.draft,
          metadata: DesignSystemMetadataV1.parse(
            JSON.parse(row.draft.metadata)
          ),
          registryItem: DesignSystemRegistryItemV1.parse(
            JSON.parse(row.draft.registryItem)
          ),
          previewImageObjectId: row.draft.previewImageObjectId,
        }
      : null,
    versions: row.versions.map((version) => ({
      ...version,
      metadata: DesignSystemMetadataV1.parse(JSON.parse(version.metadata)),
      registryItem: DesignSystemRegistryItemV1.parse(
        JSON.parse(version.registryItem)
      ),
    })),
    events: row.events,
    reviews: row.reviews.map((review) => ({
      revision: review.revision,
      contentDigest: review.contentDigest,
      decision: review.decision,
      comment: review.comment,
      reviewedAt: review.reviewedAt,
    })),
  }
}

export async function createAdminDesignSystemDraft(
  actorId: string,
  value: unknown
) {
  await requireGlobalAdmin(actorId)
  const draft = parseDraft(value)
  await validateRegistryDependencyGraph(draft.registryItem)
  if (
    CATALOGUE.items.some((item) => item.name === draft.slug) ||
    Object.keys(ITEMS.components).includes(draft.slug) ||
    Object.keys(ITEMS.blocks).includes(draft.slug) ||
    RESERVED_DESIGN_SYSTEM_SLUGS.has(draft.slug)
  ) {
    throw DesignSystemUseCaseError(
      "conflict",
      "This slug is already used by the static registry catalogue."
    )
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
    previewImageObjectId: draft.previewImageObjectId,
  })
  if (result.status === "forbidden") mapWriteStatus(result.status)
  if (result.status === "duplicate")
    throw DesignSystemUseCaseError(
      "conflict",
      "An item with this slug already exists."
    )
  return {
    id: result.item.id,
    kind: result.item.kind,
    slug: result.item.slug,
    revision: 1,
    contentDigest,
  }
}

export async function saveAdminDesignSystemDraft(
  actorId: string,
  input: {
    itemId: string
    expectedRevision: number
    metadata: DesignSystemDraftInputV1["metadata"]
    registryItem: RegistryItem
    previewImageObjectId: string | null
  }
) {
  await requireGlobalAdmin(actorId)
  const identity = await getDesignSystemItemIdentity(input.itemId)
  if (!identity) throw DesignSystemUseCaseError("not-found")
  const draft = parseDraft({
    kind: identity.kind,
    slug: identity.slug,
    metadata: input.metadata,
    registryItem: input.registryItem,
    previewImageObjectId: input.previewImageObjectId,
  })
  await validateRegistryDependencyGraph(draft.registryItem)
  if (draft.previewImageObjectId) {
    const image = await getDesignSystemImageObject({ itemId: input.itemId, objectId: draft.previewImageObjectId })
    if (!image) throw DesignSystemUseCaseError("bad-request", "The preview image is not a completed upload owned by this item.")
  }
  const contentDigest = designSystemContentDigest(draft)
  const result = await saveDesignSystemDraft({
    actorId,
    requiredRole: "admin",
    itemId: input.itemId,
    expectedRevision: input.expectedRevision,
    metadata: JSON.stringify(draft.metadata),
    registryItem: JSON.stringify(draft.registryItem),
    contentDigest,
    previewImageObjectId: draft.previewImageObjectId,
  })
  if (result.status === "forbidden") mapWriteStatus(result.status)
  if (result.status === "stale")
    throw DesignSystemUseCaseError(
      "conflict",
      "The draft revision changed. Reload before saving."
    )
  return { itemId: input.itemId, revision: result.revision, contentDigest }
}

export async function validateAdminDesignSystemDraft(
  actorId: string,
  input: {
    itemId: string
    expectedRevision: number
  }
) {
  await requireGlobalAdmin(actorId)
  const row = await getDesignSystemItem(input.itemId)
  if (!row) throw DesignSystemUseCaseError("not-found")
  if (!row.draft || row.draft.revision !== input.expectedRevision) {
    throw DesignSystemUseCaseError(
      "conflict",
      "The draft revision changed. Reload before reviewing."
    )
  }
  const draft = parseDraft({
    kind: row.item.kind,
    slug: row.item.slug,
    metadata: JSON.parse(row.draft.metadata),
    registryItem: JSON.parse(row.draft.registryItem),
    previewImageObjectId: row.draft.previewImageObjectId,
  })
  await validateRegistryDependencyGraph(draft.registryItem)
  if (draft.previewImageObjectId) {
    const image = await getDesignSystemImageObject({ itemId: input.itemId, objectId: draft.previewImageObjectId })
    if (!image) throw DesignSystemUseCaseError("bad-request", "The preview image is not a completed upload owned by this item.")
  }
  const contentDigest = designSystemContentDigest(draft)
  if (contentDigest !== row.draft.contentDigest) {
    throw DesignSystemUseCaseError(
      "conflict",
      "The draft digest is inconsistent. Save it again before reviewing."
    )
  }
  return { itemId: input.itemId, revision: row.draft.revision, contentDigest }
}

export async function reviewAdminDesignSystemDraft(
  actorId: string,
  input: {
    itemId: string
    expectedRevision: number
    contentDigest: string
    decision: "approved" | "rejected"
    comment: string | null
  }
) {
  const validated = await validateAdminDesignSystemDraft(actorId, input)
  if (validated.contentDigest !== input.contentDigest) {
    throw DesignSystemUseCaseError("conflict", "The reviewed digest does not match the saved draft.")
  }
  const result = await createDesignSystemReview({
    actorId,
    requiredRole: "admin",
    ...input,
  })
  if (result.status === "forbidden") mapWriteStatus(result.status)
  if (result.status === "not-found") mapWriteStatus(result.status)
  if (result.status === "stale") throw DesignSystemUseCaseError("conflict", "The draft changed before the review was recorded.")
  return { ...result, reviewedAt: result.reviewedAt.toISOString() }
}

export async function publishAdminDesignSystemDraft(
  actorId: string,
  input: {
    itemId: string
    expectedRevision: number
    expectedCurrentVersion: number | null
    contentDigest: string
  }
) {
  await requireGlobalAdmin(actorId)
  const reviewed = await validateAdminDesignSystemDraft(actorId, {
    itemId: input.itemId,
    expectedRevision: input.expectedRevision,
  })
  if (reviewed.contentDigest !== input.contentDigest) {
    throw DesignSystemUseCaseError(
      "conflict",
      "The reviewed content digest does not match the current draft."
    )
  }
  const result = await publishDesignSystemDraft({
    actorId,
    requiredRole: "admin",
    ...input,
  })
  if (result.status !== "published") mapWriteStatus(result.status)
  return {
    itemId: result.itemId,
    version: result.version,
    contentDigest: result.contentDigest,
    publishedAt: result.publishedAt.toISOString(),
  }
}

export async function rollbackAdminDesignSystemPublication(
  actorId: string,
  input: {
    itemId: string
    expectedCurrentVersion: number
    targetVersion: number
    reason: string
  }
) {
  await requireGlobalAdmin(actorId)
  const result = await rollbackDesignSystemPublication({
    actorId,
    requiredRole: "admin",
    ...input,
  })
  if (result.status !== "rolled-back") mapWriteStatus(result.status)
  return { itemId: result.itemId, currentVersion: result.currentVersion }
}

export async function unpublishAdminDesignSystemItem(
  actorId: string,
  input: {
    itemId: string
    expectedCurrentVersion: number
    reason: string
  }
) {
  await requireGlobalAdmin(actorId)
  const result = await unpublishDesignSystemItem({
    actorId,
    requiredRole: "admin",
    ...input,
  })
  if (result.status !== "unpublished") mapWriteStatus(result.status)
  return { itemId: result.itemId, unpublished: true }
}

export async function listPublishedRegistryItems(): Promise<RegistryItem[]> {
  return (await listPublishedDesignSystemItems()).map(({ registryItem }) =>
    DesignSystemRegistryItemV1.parse(JSON.parse(registryItem))
  )
}

export async function listPublishedDesignSystemEntries() {
  const entries = (await listPublishedDesignSystemEntryRows()).filter((row) => row.version !== null).map((row) => {
    const metadata = DesignSystemMetadataV1.parse(JSON.parse(row.metadata))
    const registryItem = DesignSystemRegistryItemV1.parse(JSON.parse(row.registryItem))
    return {
      kind: row.kind,
      slug: row.slug,
      name: row.slug,
      type: registryItem.type,
      version: row.version,
      metadata,
      registryItem,
      previewPath: row.previewImageObjectId
        ? `/r/versions/${row.kind === "component" ? "components" : "sections"}/${row.slug}/${row.version}/preview.webp`
        : null,
      contentDigest: row.contentDigest,
    }
  })
  return entries.sort((a, b) => a.metadata.category.localeCompare(b.metadata.category) || a.metadata.sortOrder - b.metadata.sortOrder || a.slug.localeCompare(b.slug))
}

export async function getPublishedRegistryItem(input: {
  kind: "component" | "section"
  slug: string
  version?: number
}): Promise<RegistryItem | null> {
  const row = await getPublishedDesignSystemItem(input)
  return row
    ? DesignSystemRegistryItemV1.parse(JSON.parse(row.registryItem))
    : null
}

export async function getPublishedRegistryImage(input: {
  kind: "component" | "section"
  slug: string
  version: number
}) {
  return getPublishedDesignSystemImage(input)
}
