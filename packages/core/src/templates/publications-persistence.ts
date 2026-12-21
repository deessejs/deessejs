import { listPendingTemplatePublicationRows } from "@workspace/database/queries/template/publications"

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
