import {
  approveBlockPublicationRow,
  findOrganizationBlockPublicationRow,
  findPublishedBlockRow,
  insertOfficialBlockPublicationRow,
  listOfficialBlockPublicationRows,
  listOrganizationBlockPublicationRows,
  listPendingBlockPublicationRows,
  listPublishedBlockRows,
  rejectBlockPublicationRow,
  withOrganizationBlockDraftTransaction,
} from "@workspace/database/queries/blocks"
import { hasManagingRole } from "@workspace/auth/organization/roles"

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
    })
    return { kind: "submitted", row }
  })
}

export async function listPublishedBlocks(
  hasPro: boolean
): Promise<PublicBlockRecord[]> {
  return listPublishedBlockRows(hasPro)
}

export async function resolvePublishedBlock(input: {
  organizationSlug: string
  slug: string
  hasPro: boolean
}): Promise<PublicBlockRecord | null> {
  return findPublishedBlockRow(input)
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
  return approveBlockPublicationRow(input)
}

export async function rejectBlockPublication(input: {
  publicationId: string
  reviewedBy: string
  reviewedAt: Date
  reviewReason: string
}) {
  return rejectBlockPublicationRow(input)
}

export async function listOfficialBlockPublications(): Promise<
  BlockPublicationRecord[]
> {
  return listOfficialBlockPublicationRows()
}

export async function createOfficialBlockPublication(input: {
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
  return insertOfficialBlockPublicationRow(input)
}
