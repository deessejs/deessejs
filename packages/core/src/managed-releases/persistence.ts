import { randomUUID } from "node:crypto"
import {
  findBlockReleaseRequirement,
  findBlockReleaseTargetById,
  findManagedReleaseById,
  findManagedReleaseTarget,
  findManagedReleaseTargetAccess,
  findOrganizationMemberRole,
  findOrganizationReleaseDestination,
  findPlatformUserRole,
  findReleaseOrganizationForMember,
  findReleaseTargetByVersion,
  findReleaseUploadById,
  findReleaseUploadByIdempotency,
  findTemplateReleaseRequirement,
  findTemplateReleaseTargetById,
  insertReleaseUploadAttempt,
  listEligibleManagedReleaseRows,
  listManagedReleaseRows,
  listPaidManagedReleaseTargets,
  listReleaseTargetVersions,
  markReleaseUploadFailed,
  withdrawManagedRelease,
  withManagedReleaseFinalizationTransaction,
} from "@workspace/database/queries/managed-releases"

export interface ManagedReleaseUpload {
  id: string
  idempotencyKey: string
  requestFingerprint: string
  kind: "template" | "block"
  ownerType: "platform" | "organization"
  organizationId: string | null
  templateId: string | null
  blockPublicationId: string | null
  slug: string
  version: string
  digest: string
  descriptorDigest: string
  archiveSize: number
  stagedKey: string
  state: "pending" | "sealing" | "failed" | "completed" | "cancelled" | "expired"
  fence: number
  expiresAt: Date
  createdBy: string
  createdAt: Date
}

export interface ManagedReleaseRecord {
  id: string
  kind: "template" | "block"
  ownerType: "platform" | "organization"
  organizationId: string | null
  templateId: string | null
  blockPublicationId: string | null
  slug: string
  version: string
  archiveKey: string
  digest: string
  descriptorDigest: string
  previewKey: string | null
  archiveSize: number
  publishedBy: string
  status: "ready" | "withdrawn"
  createdAt: Date
  withdrawnAt: Date | null
}

export class ManagedReleaseUploadExpiredError extends Error {}
export class ManagedReleaseVersionNotNewerError extends Error {}
export class ManagedReleaseInsertFailedError extends Error {}

export interface ManagedReleaseListRow {
  id: string
  kind: "template" | "block"
  ownerType: "platform" | "organization"
  organizationId: string | null
  slug: string
  version: string
  digest: string
  status: "ready" | "withdrawn"
  previewKey: string | null
  templateId: string | null
  blockPublicationId: string | null
}

function compareVersion(left: string, right: string): number {
  const a = left.split(".").map(BigInt)
  const b = right.split(".").map(BigInt)
  for (let index = 0; index < 3; index += 1) {
    if ((a[index] ?? 0n) !== (b[index] ?? 0n))
      return (a[index] ?? 0n) < (b[index] ?? 0n) ? -1 : 1
  }
  return 0
}

export async function findManagedReleaseTargetId(input: {
  kind: "template" | "block"
  slug: string
  destination: string
}): Promise<string | null> {
  return findManagedReleaseTarget(input.destination === "deessejs"
    ? { kind: input.kind, slug: input.slug, ownerType: "platform" }
    : { kind: input.kind, slug: input.slug, ownerType: "organization", organizationSlug: input.destination })
}

export async function isCurrentManagedReleaseAdmin(userId: string): Promise<boolean> {
  return (await findPlatformUserRole(userId)) === "admin"
}

export async function getManagedReleaseMemberRole(input: {
  userId: string
  organizationId: string
}): Promise<string | null> {
  return findOrganizationMemberRole(input)
}

export async function findManagedReleaseOrganization(input: {
  userId: string
  organizationSlug: string
}): Promise<{ id: string } | null> {
  return findReleaseOrganizationForMember(input)
}

export async function findManagedTemplateTarget(targetId: string): Promise<{
  slug: string
  ownerType: "platform" | "organization"
  organizationId: string | null
} | null> {
  return findTemplateReleaseTargetById(targetId)
}

export async function findManagedBlockTarget(targetId: string): Promise<{
  slug: string
  ownerType: "platform" | "organization"
  organizationId: string | null
  publicationState: "private" | "current" | "superseded"
  reviewStatus: "draft" | "pending" | "approved" | "rejected"
} | null> {
  return findBlockReleaseTargetById(targetId)
}

export async function findManagedTemplateReleaseRequirement(input: {
  slug: string
  ownerType: "platform" | "organization"
  organizationId?: string
}): Promise<{ access: "free" | "paid"; sourceType: "github" | "managed" } | null> {
  return findTemplateReleaseRequirement(input)
}

export async function findManagedBlockReleaseRequirement(input: {
  slug: string
  ownerType: "platform" | "organization"
  organizationId?: string
}): Promise<{ access: "free" | "paid" } | null> {
  return findBlockReleaseRequirement(input)
}

export async function findManagedReleaseOrganizationDestination(input: {
  organizationId: string
  destination: string
}): Promise<{ id: string } | null> {
  return findOrganizationReleaseDestination(input)
}

export async function findManagedReleaseVersion(input: {
  kind: "template" | "block"
  targetId: string
  version: string
}): Promise<{ digest: string; descriptorDigest: string } | null> {
  return findReleaseTargetByVersion(input)
}

export async function listManagedReleaseVersions(input: {
  kind: "template" | "block"
  targetId: string
}): Promise<Array<{ version: string }>> {
  return listReleaseTargetVersions(input)
}

export async function createManagedReleaseUpload(input: {
  id: string
  idempotencyKey: string
  requestFingerprint: string
  kind: "template" | "block"
  ownerType: "platform" | "organization"
  organizationId: string | null
  templateId: string | null
  blockPublicationId: string | null
  slug: string
  version: string
  digest: string
  descriptorDigest: string
  archiveSize: number
  stagedKey: string
  expiresAt: Date
  createdBy: string
}): Promise<boolean> {
  return insertReleaseUploadAttempt(input)
}

export async function failManagedReleaseUpload(id: string): Promise<void> {
  await markReleaseUploadFailed(id)
}

export async function getManagedReleaseTargetAccess(input: {
  kind: "template" | "block"
  targetId: string
}): Promise<string | undefined> {
  return findManagedReleaseTargetAccess(input)
}

export async function withdrawManagedReleaseById(input: {
  releaseId: string
  withdrawnAt: Date
}): Promise<{ id: string } | null> {
  return withdrawManagedRelease(input)
}

export async function findManagedReleaseUpload(
  id: string
): Promise<ManagedReleaseUpload | null> {
  return findReleaseUploadById(id)
}

export async function findManagedReleaseUploadByKey(input: {
  userId: string
  idempotencyKey: string
}): Promise<ManagedReleaseUpload | null> {
  return findReleaseUploadByIdempotency(input)
}

export async function listManagedReleases(input: {
  organizationId?: string
}): Promise<ManagedReleaseListRow[]> {
  return listManagedReleaseRows(input)
}

export async function listPublicPaidManagedReleaseTargets(): Promise<{
  templateIds: string[]
  blockPublicationIds: string[]
}> {
  return listPaidManagedReleaseTargets()
}

export async function listEligibleManagedReleases(input: {
  kind: "template" | "block"
  slug: string
  ownerType: "platform" | "organization"
  organizationId?: string
  version?: string
}): Promise<ManagedReleaseRecord[]> {
  return listEligibleManagedReleaseRows(input)
}

export async function getManagedReleaseById(
  id: string
): Promise<ManagedReleaseRecord | null> {
  return findManagedReleaseById(id)
}

export async function finalizeManagedReleaseUpload(input: {
  upload: ManagedReleaseUpload
  targetId: string
  publishedBy: string
  descriptorDigest: string
  archiveSize: number
  hasPreview: boolean
  sealArtifacts(keys: { archiveKey: string; previewKey: string | null }): Promise<void>
}) {
  return withManagedReleaseFinalizationTransaction(async (transaction) => {
    const locked = await transaction.lockUpload(input.upload.id)
    if (!locked || locked.state !== "pending" || locked.expiresAt <= new Date())
      throw new ManagedReleaseUploadExpiredError("UPLOAD_ATTEMPT_EXPIRED")
    await transaction.markSealing(locked.id, locked.fence + 1)
    await transaction.lockTarget(input.upload.kind, input.targetId)
    const versions = await transaction.listVersions(
      input.upload.kind,
      input.targetId
    )
    const highest = versions.sort(compareVersion).at(-1)
    if (highest && compareVersion(input.upload.version, highest) <= 0) {
      await transaction.markFailed(locked.id)
      throw new ManagedReleaseVersionNotNewerError("VERSION_NOT_NEWER")
    }
    const archiveKey = `managed-releases/sealed/${input.upload.kind}/${input.upload.ownerType}/${input.upload.organizationId ?? "deessejs"}/${input.upload.slug}/${input.upload.version}/${randomUUID()}.tar.gz`
    const previewKey = input.hasPreview
      ? `managed-releases/previews/${input.upload.kind}/${randomUUID()}`
      : null
    await input.sealArtifacts({ archiveKey, previewKey })
    const release = await transaction.insertRelease({
      kind: input.upload.kind,
      ownerType: input.upload.ownerType,
      organizationId: input.upload.organizationId,
      templateId: input.upload.templateId,
      blockPublicationId: input.upload.blockPublicationId,
      slug: input.upload.slug,
      version: input.upload.version,
      archiveKey,
      digest: input.upload.digest,
      descriptorDigest: input.descriptorDigest,
      previewKey,
      archiveSize: input.archiveSize,
      publishedBy: input.publishedBy,
    })
    await transaction.markCompleted(locked.id)
    if (!release) throw new ManagedReleaseInsertFailedError()
    return {
      release: { ...release, createdAt: release.createdAt.toISOString() },
    }
  })
}
