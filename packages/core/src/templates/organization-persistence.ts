import {
  createOrganizationTemplate as createOrganizationTemplateRow,
  findOrganizationTemplateForSubmission,
  listCurrentOrganizationTemplatePublicationRows,
  listOrganizationTemplatePublicationRows,
  listOrganizationTemplateRows,
  submitOrganizationTemplatePublication,
  unpublishOrganizationTemplatePublication,
  withdrawOrganizationTemplatePublication,
} from "@workspace/database/queries/organization-templates"

export async function listOrganizationTemplates(organizationId: string): Promise<Array<{
  id: string
  slug: string
  name: string
  descriptionOverride: string | null
  owner: string | null
  repo: string | null
  sourceType: "github" | "managed"
  category: string
  labels: string[]
  imageObjectId: string | null
  licenseFallback: string | null
  canonicalUrl: string | null
  repositoryName: string | null
  repositoryDescription: string | null
  snapshotLicense: string | null
  stars: number | null
  fetchedAt: Date | null
}>> {
  return listOrganizationTemplateRows(organizationId)
}

export async function listOrganizationTemplatePublications(templateIds: string[]): Promise<Array<{
  templateId: string
  reviewStatus: "pending" | "approved" | "rejected" | "withdrawn"
  publicationState: "current" | "superseded" | "unpublished" | "removed"
  submittedAt: Date
  reviewReason: string | null
}>> {
  return listOrganizationTemplatePublicationRows(templateIds)
}

export async function listCurrentOrganizationTemplatePublications(templateIds: string[]): Promise<Array<{ id: string; templateId: string }>> {
  return listCurrentOrganizationTemplatePublicationRows(templateIds)
}

export async function getOrganizationTemplateForSubmission(input: { templateId: string; organizationId: string }): Promise<{
  id: string
  slug: string
  name: string
  descriptionOverride: string | null
  owner: string | null
  repo: string | null
  sourceType: "github" | "managed"
  category: string
  labels: string[]
  imageName: string | null
  imageObjectId: string | null
  licenseFallback: string | null
} | null> {
  return findOrganizationTemplateForSubmission(input)
}

export async function createOrganizationTemplate(input: {
  userId: string
  organizationId: string
  isManagingRole(role: string): boolean
  template: {
    slug: string
    name: string
    descriptionOverride: string | null
    owner: string | null
    repo: string | null
    sourceType: "github" | "managed"
    category: string
    labels: string[]
    licenseFallback: string | null
  }
  snapshot?: {
    repositoryName: string
    repositoryDescription: string | null
    canonicalUrl: string
    license: string | null
    topics: string[]
    readme: string | null
    repositoryUpdatedAt: Date | null
    stars: number
    fetchedAt: Date
    previewImageObjectId: string | null
  }
}): Promise<
  | { kind: "forbidden" }
  | { kind: "duplicate" }
  | { kind: "created"; template: { id: string; slug: string; name: string } }
> {
  return createOrganizationTemplateRow(input)
}

export interface SubmitOrganizationTemplateInput {
  userId: string
  organizationId: string
  organizationSlug: string
  organizationName: string
  templateId: string
  sourceCommit: string
  previewImageObjectId: string | null
  submittedBy: string
  distributionRightsConfirmed: boolean
  isManagingRole(role: string): boolean
  publication: {
    slug: string
    name: string
    description: string
    owner: string
    repo: string
    category: string
    labels: string[]
    imageName: string | null
    license: string
    repositoryName: string
    canonicalUrl: string
    repositoryDescription: string | null
    readme: string | null
    stars: number
    repositoryUpdatedAt: Date | null
  }
}

export async function submitOrganizationTemplate(input: SubmitOrganizationTemplateInput): Promise<
  | { kind: "forbidden" }
  | { kind: "not-found" }
  | { kind: "pending" }
  | { kind: "created"; publication: { id: string; sourceCommit: string } }
> {
  return submitOrganizationTemplatePublication(input)
}

export async function withdrawOrganizationTemplateSubmission(input: {
  userId: string
  organizationId: string
  templateId: string
  isManagingRole(role: string): boolean
}): Promise<{ kind: "forbidden" } | { kind: "not-pending" } | { kind: "withdrawn"; id: string }> {
  return withdrawOrganizationTemplatePublication(input)
}

export async function unpublishOrganizationTemplate(input: {
  userId: string
  organizationId: string
  templateId: string
  publicationId: string
  removedAt: Date
  isManagingRole(role: string): boolean
}): Promise<{ kind: "forbidden" } | { kind: "not-found" } | { kind: "not-current" } | { kind: "removed"; id: string }> {
  return unpublishOrganizationTemplatePublication(input)
}
