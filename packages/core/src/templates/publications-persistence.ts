import {
  approveTemplatePublicationRow,
  listPendingTemplatePublicationRows,
  rejectTemplatePublicationRow,
} from "@workspace/database/queries/template-publications"

export interface PendingTemplatePublicationRow {
  id: string
  templateId: string
  organizationName: string
  organizationSlug: string
  slug: string
  name: string
  description: string
  owner: string
  repo: string
  category: string
  labels: string[]
  license: string
  canonicalUrl: string
  sourceCommit: string
  submittedAt: Date
  distributionRightsConfirmed: boolean
  stars: number | null
  repositoryName: string
  imageObjectId: string | null
}

export async function listPendingTemplatePublications(): Promise<
  PendingTemplatePublicationRow[]
> {
  return listPendingTemplatePublicationRows()
}

export async function approveTemplatePublication(input: {
  publicationId: string
  adminUserId: string
  reviewedAt: Date
  reviewReason: string | null
}) {
  return approveTemplatePublicationRow(input)
}

export async function rejectTemplatePublication(input: {
  publicationId: string
  adminUserId: string
  reviewedAt: Date
  reviewReason: string
}) {
  return rejectTemplatePublicationRow(input)
}
