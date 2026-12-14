import { parseBlockDescriptor } from "@workspace/registry/v1"
import type { TemplateSourceAdapter } from "@workspace/registry/v1"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { getCurrentAdminActor } from "@/admin/persistence.js"
import { findOrganizationForMember } from "@/organization/membership.js"
import {
  createOrganizationBlockDraft,
  persistOfficialBlockPublication,
  findOrganizationBlockPublication,
  submitOrganizationBlockRevision,
} from "@/blocks/persistence.js"
import { parseGitHubRepositoryUrl } from "@/templates/repository-source.js"

const cleanDirectory = (value: string) => value.split("/").filter(Boolean).join("/")
const descriptorPath = (value: string) => [cleanDirectory(value), "deesse-block.json"].filter(Boolean).join("/")

function parseDescriptor(raw: unknown) {
  const parsed = parseBlockDescriptor(raw)
  return parsed.success
    ? { kind: "valid" as const, descriptor: JSON.stringify(parsed.data) }
    : { kind: "invalid" as const, message: parsed.diagnostics.map((item) => item.message).join(" ") }
}

export async function createOfficialBlock(input: {
  userId: string
  slug: string
  name: string
  description: string
  category: string
  access: "free" | "paid"
  repositoryUrl: string
  subdirectory: string
  source: TemplateSourceAdapter
}): Promise<
  | { kind: "forbidden" }
  | { kind: "invalid-repository" }
  | { kind: "invalid-json" }
  | { kind: "invalid-descriptor"; message: string }
  | { kind: "conflict" }
  | { kind: "created"; row: { id: string; slug: string; name: string; sourceCommit: string } | undefined }
> {
  if (!(await getCurrentAdminActor(input.userId))) return { kind: "forbidden" }
  const repository = parseGitHubRepositoryUrl(input.repositoryUrl)
  if (!repository) return { kind: "invalid-repository" }
  const repositoryUrl = `${repository.owner}/${repository.repo}`
  const revision = await input.source.resolveRevision(repositoryUrl, "HEAD")
  const snapshot = await input.source.resolve({ repository: repositoryUrl, ref: revision })
  let raw: unknown
  try {
    raw = JSON.parse(new TextDecoder().decode(await snapshot.readFile(descriptorPath(input.subdirectory))) )
  } catch {
    return { kind: "invalid-json" }
  }
  const descriptor = parseDescriptor(raw)
  if (descriptor.kind === "invalid") return { kind: "invalid-descriptor", message: descriptor.message }
  return persistOfficialBlockPublication({
    userId: input.userId,
    slug: input.slug,
    name: input.name,
    description: input.description,
    category: input.category,
    access: input.access,
    repositoryUrl,
    subdirectory: cleanDirectory(input.subdirectory),
    sourceCommit: snapshot.revision,
    descriptor: descriptor.descriptor,
    reviewedAt: new Date(),
  })
}

export async function createOrganizationBlock(input: {
  userId: string
  organizationSlug: string
  slug: string
  name: string
  description: string
  category: string
  repositoryUrl: string
  subdirectory: string
  source: TemplateSourceAdapter
}): Promise<
  | { kind: "forbidden" }
  | { kind: "invalid-repository" }
  | { kind: "invalid-json" }
  | { kind: "invalid-descriptor"; message: string }
  | { kind: "created"; row: { id: string; sourceCommit: string } | undefined }
> {
  const organization = await findOrganizationForMember(input.userId, input.organizationSlug)
  if (!organization || !hasManagingRole(organization.role)) return { kind: "forbidden" }
  const repository = parseGitHubRepositoryUrl(input.repositoryUrl)
  if (!repository) return { kind: "invalid-repository" }
  const repositoryUrl = `${repository.owner}/${repository.repo}`
  const revision = await input.source.resolveRevision(repositoryUrl, "HEAD")
  const snapshot = await input.source.resolve({ repository: repositoryUrl, ref: revision })
  const bytes = await snapshot.readFile(descriptorPath(input.subdirectory))
  let raw: unknown
  try {
    raw = JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return { kind: "invalid-json" }
  }
  const descriptor = parseDescriptor(raw)
  if (descriptor.kind === "invalid") return { kind: "invalid-descriptor", message: descriptor.message }
  const created = await createOrganizationBlockDraft({
    userId: input.userId,
    organizationId: organization.id,
    organizationSlug: organization.slug,
    slug: input.slug,
    name: input.name,
    description: input.description,
    category: input.category,
    repositoryUrl,
    subdirectory: input.subdirectory,
    sourceCommit: snapshot.revision,
    descriptor: descriptor.descriptor,
  })
  return created.kind === "forbidden" ? created : { kind: "created", row: created.row }
}

export async function submitOrganizationBlockRevisionFromSource(input: {
  userId: string
  organizationSlug: string
  blockId: string
  ref: string
  source: TemplateSourceAdapter
}): Promise<
  | { kind: "forbidden" }
  | { kind: "not-found" }
  | { kind: "invalid-descriptor"; message: string }
  | { kind: "submitted"; row: { id: string; sourceCommit: string } | undefined }
> {
  const organization = await findOrganizationForMember(input.userId, input.organizationSlug)
  if (!organization || !hasManagingRole(organization.role)) return { kind: "forbidden" }
  const previous = await findOrganizationBlockPublication({ blockId: input.blockId, organizationId: organization.id })
  if (!previous) return { kind: "not-found" }
  const revision = await input.source.resolveRevision(previous.repositoryUrl, input.ref)
  const snapshot = await input.source.resolve({ repository: previous.repositoryUrl, ref: revision })
  const raw = JSON.parse(new TextDecoder().decode(await snapshot.readFile(descriptorPath(previous.subdirectory)))) as unknown
  const descriptor = parseDescriptor(raw)
  if (descriptor.kind === "invalid") return { kind: "invalid-descriptor", message: descriptor.message }
  const submitted = await submitOrganizationBlockRevision({
    userId: input.userId,
    organizationId: organization.id,
    organizationSlug: organization.slug,
    previous,
    sourceCommit: snapshot.revision,
    descriptor: descriptor.descriptor,
  })
  return submitted.kind === "forbidden" ? submitted : { kind: "submitted", row: submitted.row }
}
