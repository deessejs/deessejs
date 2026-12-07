import {
  approveBlockPublicationRow,
  findPublishedBlockRow,
  insertOfficialBlockPublicationRow,
  listOfficialBlockPublicationRows,
  listPendingBlockPublicationRows,
  listPublishedBlockRows,
  rejectBlockPublicationRow,
} from "@workspace/database/queries/blocks"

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
