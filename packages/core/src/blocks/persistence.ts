import { findOrganizationBlockPublicationRow, findPublishedBlockRow, listOfficialBlockPublicationRows, listOrganizationBlockPublicationRows, listPublishedBlockRows } from "@workspace/database/queries/blocks/catalog"
import { withOfficialBlockPublicationTransaction, listPendingBlockPublicationRows, rejectBlockPublicationRow, withBlockPublicationApprovalTransaction } from "@workspace/database/queries/blocks/publications"
import { withOrganizationBlockDraftTransaction } from "@workspace/database/queries/blocks/drafts"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { hasOrganizationProEntitlement } from "../organization/entitlement.js"

export interface BlockPublicationRecord {
  id: string
  ownerType: "platform" | "organization"
  organizationId: string | null
  organizationSlug: string | null
  submittedBy: string
  slug: string
  name: string
  description: string
  category: string
  access: "free" | "paid"
  repositoryUrl: string
  subdirectory: string
  sourceCommit: string
  descriptor: string
  reviewStatus: "draft" | "pending" | "approved" | "rejected"
  publicationState: "private" | "current" | "superseded"
  submittedAt: Date
  reviewedBy: string | null
  reviewedAt: Date | null
  reviewReason: string | null
}

export interface PublicBlockRecord {
  id: string
  ownerType: "platform" | "organization"
  organizationSlug: string | null
  slug: string
  name: string
  description: string
  category: string
  repositoryUrl: string
  subdirectory: string
  sourceCommit: string
  descriptor: string
}

export async function listOrganizationBlockPublications(
  organizationId: string
): Promise<BlockPublicationRecord[]> {
  return listOrganizationBlockPublicationRows(organizationId)
}

export async function findOrganizationBlockPublication(input: {
  blockId: string
  organizationId: string
}): Promise<BlockPublicationRecord | null> {
  return findOrganizationBlockPublicationRow(input)
}

export async function createOrganizationBlockDraft(input: {
  userId: string
  organizationId: string
  organizationSlug: string
  slug: string
  name: string
  description: string
  category: string
  repositoryUrl: string
  subdirectory: string
  sourceCommit: string
  descriptor: string
}): Promise<
  | { kind: "forbidden" }
  | { kind: "created"; row: { id: string; sourceCommit: string } | undefined }
> {
  return withOrganizationBlockDraftTransaction(async (transaction) => {
    const role = await transaction.findManagingRole(
      input.userId,
      input.organizationId
    )
    if (!role || !hasManagingRole(role)) return { kind: "forbidden" }
    const row = await transaction.insertDraft({
      organizationId: input.organizationId,
      organizationSlug: input.organizationSlug,
      submittedBy: input.userId,
      slug: input.slug,
      name: input.name,
      description: input.description,
      category: input.category,
      repositoryUrl: input.repositoryUrl,
      subdirectory: input.subdirectory,
      sourceCommit: input.sourceCommit,
      descriptor: input.descriptor,
      reviewStatus: "draft",
      publicationState: "private",
    })
    return { kind: "created", row }
  })
}

export async function submitOrganizationBlockRevision(input: {
  userId: string
  organizationId: string
  organizationSlug: string
  previous: BlockPublicationRecord
  sourceCommit: string
  descriptor: string
}): Promise<
  | { kind: "forbidden" }
  | { kind: "submitted"; row: { id: string; sourceCommit: string } | undefined }
> {
  return withOrganizationBlockDraftTransaction(async (transaction) => {
    const role = await transaction.findManagingRole(
      input.userId,
      input.organizationId
    )
    if (!role || !hasManagingRole(role)) return { kind: "forbidden" }
    const row = await transaction.insertDraft({
      organizationId: input.organizationId,
      organizationSlug: input.organizationSlug,
      submittedBy: input.userId,
      slug: input.previous.slug,
      name: input.previous.name,
      description: input.previous.description,
      category: input.previous.category,
      repositoryUrl: input.previous.repositoryUrl,
      subdirectory: input.previous.subdirectory,
      sourceCommit: input.sourceCommit,
      descriptor: input.descriptor,
      reviewStatus: "pending",
      publicationState: "private",
    })
    return { kind: "submitted", row }
  })
}

async function callerHasOrganizationPro(input: {
  userId?: string
  activeOrganizationId?: string | null
}): Promise<boolean> {
  if (!input.userId || !input.activeOrganizationId) return false
  return hasOrganizationProEntitlement(input.userId, input.activeOrganizationId)
}

export async function listPublishedBlocksForCaller(input: {
  userId?: string
  activeOrganizationId?: string | null
}): Promise<PublicBlockRecord[]> {
  const hasPro = await callerHasOrganizationPro(input)
  return listPublishedBlockRows({
    platformAccess: hasPro ? "all" : "free",
    organizationAccess: "all",
  })
}

export async function resolvePublishedBlockForCaller(input: {
  organizationSlug: string
  slug: string
  userId?: string
  activeOrganizationId?: string | null
}): Promise<PublicBlockRecord | null> {
  const hasPro = await callerHasOrganizationPro(input)
  return findPublishedBlockRow({
    ownerType: input.organizationSlug === "official" ? "platform" : "organization",
    ...(input.organizationSlug === "official" ? {} : { organizationSlug: input.organizationSlug }),
    slug: input.slug,
    access:
      input.organizationSlug === "official" && !hasPro ? "free" : "all",
  })
}

export async function listPendingBlockPublications(): Promise<
  BlockPublicationRecord[]
> {
  return listPendingBlockPublicationRows()
}

export async function approveBlockPublication(input: {
  publicationId: string
  reviewedBy: string
  reviewedAt: Date
  reviewReason: string | null
}) {
  return withBlockPublicationApprovalTransaction(async (transaction) => {
    const pending = await transaction.lockPending(input.publicationId)
    if (!pending) return { kind: "not-pending" as const }
    if (pending.ownerType !== "organization" || !pending.organizationSlug) return { kind: "invalid-owner" as const }
    await transaction.supersedeCurrent(pending.organizationSlug, pending.slug, "superseded")
    const row = await transaction.approve({
      ...input,
      reviewStatus: "approved",
      publicationState: "current",
    })
    return { kind: "approved" as const, row }
  })
}

export async function rejectBlockPublication(input: {
  publicationId: string
  reviewedBy: string
  reviewedAt: Date
  reviewReason: string
}) {
  return rejectBlockPublicationRow({ ...input, reviewStatus: "rejected" })
}

export async function listOfficialBlockPublications(): Promise<
  BlockPublicationRecord[]
> {
  return listOfficialBlockPublicationRows()
}

export async function persistOfficialBlockPublication(input: {
  userId: string
  slug: string
  name: string
  description: string
  category: string
  access: "free" | "paid"
  repositoryUrl: string
  subdirectory: string
  sourceCommit: string
  descriptor: string
  reviewedAt: Date
}) {
  return withOfficialBlockPublicationTransaction(async (transaction) => {
    if ((await transaction.findUserRole(input.userId)) !== "admin") return { kind: "forbidden" as const }
    return transaction.create({
      ...input,
      submittedBy: input.userId,
      reviewedBy: input.userId,
      reviewReason: null,
      reviewStatus: "approved",
      publicationState: "current",
    })
  })
}
