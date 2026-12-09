import { createHash, randomUUID } from "node:crypto"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { hasOrganizationProEntitlement } from "../organization/entitlement.js"
import {
  createManagedReleaseUpload,
  failManagedReleaseUpload,
  findManagedBlockReleaseRequirement,
  findManagedBlockTarget,
  getManagedReleaseById,
  getManagedReleaseMemberRole,
  findManagedReleaseOrganization,
  findManagedReleaseOrganizationDestination,
  findManagedReleaseTargetId,
  getManagedReleaseTargetAccess,
  findManagedReleaseUpload,
  findManagedReleaseUploadByKey,
  findManagedReleaseVersion,
  findManagedTemplateReleaseRequirement,
  findManagedTemplateTarget,
  isCurrentManagedReleaseAdmin,
  listEligibleManagedReleases,
  listManagedReleases,
  listManagedReleaseVersions,
  listPublicPaidManagedReleaseTargets,
  withdrawManagedReleaseById,
  ManagedReleaseUploadExpiredError,
  ManagedReleaseVersionNotNewerError,
  type ManagedReleaseListRow,
  type ManagedReleaseUpload,
} from "./persistence.js"
import { finalizeManagedReleaseUploadFromStaging, ManagedReleaseArchiveValidationError } from "./finalize-upload.js"
import { getManagedReleaseStorage } from "./storage.js"

export type ManagedReleaseFailure = { kind: "unauthorized" | "forbidden" | "not-found" | "conflict" | "bad-request" | "internal"; message?: string }
export class ManagedReleaseUseCaseError extends Error {
  constructor(readonly failure: ManagedReleaseFailure) { super(failure.message ?? failure.kind) }
}
function fail(failure: ManagedReleaseFailure): never {
  throw new ManagedReleaseUseCaseError(failure)
}
function conflict(message: string): never {
  return fail({ kind: "conflict", message })
}
const sha = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex")

function compareVersion(left: string, right: string): number {
  const a = left.split(".").map(BigInt)
  const b = right.split(".").map(BigInt)
  for (let index = 0; index < 3; index += 1) {
    if ((a[index] ?? 0n) !== (b[index] ?? 0n)) return (a[index] ?? 0n) < (b[index] ?? 0n) ? -1 : 1
  }
  return 0
}

type Target = { kind: "template" | "block"; targetId: string; destination: string }
type Owner = { ownerType: "platform" | "organization"; organizationId: string | null; slug: string }

async function requirePlatformAdmin(userId: string) {
  if (!(await isCurrentManagedReleaseAdmin(userId))) fail({ kind: "forbidden" })
}

async function requireOrganizationPublisher(userId: string, organizationId: string) {
  const role = await getManagedReleaseMemberRole({ userId, organizationId })
  if (!role) fail({ kind: "not-found" })
  if (!hasManagingRole(role) || !(await hasOrganizationProEntitlement(userId, organizationId))) {
    fail({ kind: "forbidden", message: "Organization publishing requires a managing role and an assigned active Pro seat." })
  }
}

async function authorizeTemplateTarget(userId: string, target: Target): Promise<Owner> {
  const row = await findManagedTemplateTarget(target.targetId)
  if (!row) fail({ kind: "not-found" })
  if (row.ownerType === "platform") {
    if (target.destination !== "deessejs") fail({ kind: "forbidden" })
    await requirePlatformAdmin(userId)
    return { ownerType: "platform", organizationId: null, slug: row.slug }
  }
  const organizationId = row.organizationId
  if (!organizationId) fail({ kind: "not-found" })
  if (target.destination !== organizationId) {
    const destination = await findManagedReleaseOrganizationDestination({ organizationId, destination: target.destination })
    if (!destination) fail({ kind: "forbidden" })
  }
  await requireOrganizationPublisher(userId, organizationId)
  return { ownerType: "organization", organizationId, slug: row.slug }
}

async function authorizeBlockTarget(userId: string, target: Target): Promise<Owner> {
  const row = await findManagedBlockTarget(target.targetId)
  if (!row) fail({ kind: "not-found" })
  if (row.ownerType === "platform") {
    if (row.publicationState !== "current" || row.reviewStatus !== "approved") fail({ kind: "not-found" })
    if (target.destination !== "deessejs") fail({ kind: "forbidden" })
    await requirePlatformAdmin(userId)
    return { ownerType: "platform", organizationId: null, slug: row.slug }
  }
  if (row.publicationState !== "private" && (row.publicationState !== "current" || row.reviewStatus !== "approved")) fail({ kind: "not-found" })
  if (!row.organizationId) fail({ kind: "not-found" })
  const organizationId = row.organizationId
  if (!organizationId) fail({ kind: "not-found" })
  const destination = await findManagedReleaseOrganizationDestination({ organizationId, destination: target.destination })
  if (!destination) fail({ kind: "forbidden" })
  await requireOrganizationPublisher(userId, organizationId)
  return { ownerType: "organization", organizationId, slug: row.slug }
}

async function authorizeTarget(userId: string, target: Target): Promise<Owner> {
  return target.kind === "template"
    ? authorizeTemplateTarget(userId, target)
    : authorizeBlockTarget(userId, target)
}

async function resumeUploadAttempt(attempt: ManagedReleaseUpload, fingerprint: string) {
  if (attempt.requestFingerprint !== fingerprint) conflict("IDEMPOTENCY_KEY_REUSED")
  const targetId = attempt.kind === "template" ? attempt.templateId : attempt.blockPublicationId
  if (!targetId) conflict("UPLOAD_ATTEMPT_EXPIRED")
  const release = await findManagedReleaseVersion({ kind: attempt.kind, targetId, version: attempt.version })
  if (release?.digest === attempt.digest && release.descriptorDigest === attempt.descriptorDigest) {
    if (attempt.state === "pending") {
      await failManagedReleaseUpload(attempt.id)
      await getManagedReleaseStorage().staging.deleteObject(attempt.stagedKey)
    }
    return { uploadId: "", uploadUrl: "", alreadyPublished: true }
  }
  if (attempt.state === "completed" || attempt.state !== "pending" || attempt.expiresAt <= new Date()) conflict("UPLOAD_ATTEMPT_EXPIRED")
  return { uploadId: attempt.id, uploadUrl: await getManagedReleaseStorage().staging.createUploadUrl({ key: attempt.stagedKey, contentType: "application/gzip", expiresInSeconds: 300 }), alreadyPublished: false }
}

export async function beginManagedRelease(input: {
  userId: string
  kind: "template" | "block"
  slug: string
  destination: string
  version: string
  digest: string
  descriptorDigest: string
  archiveSize: number
  idempotencyKey: string
}) {
  const platformTarget = input.destination === "deessejs"
  const targetId = await findManagedReleaseTargetId({
    kind: input.kind,
    slug: input.slug,
    ownerType: platformTarget ? "platform" : "organization",
    ...(!platformTarget ? { organizationSlug: input.destination } : {}),
  })
  if (!targetId) fail({ kind: "not-found" })
  const owner = await authorizeTarget(input.userId, { kind: input.kind, targetId, destination: input.destination })
  const fingerprint = sha(Buffer.from(JSON.stringify({ ...input, destination: owner.organizationId ?? "deessejs", slug: owner.slug })))
  const attempt = await findManagedReleaseUploadByKey({ userId: input.userId, idempotencyKey: input.idempotencyKey })
  if (attempt) return resumeUploadAttempt(attempt, fingerprint)
  const sameVersion = await findManagedReleaseVersion({ kind: input.kind, targetId, version: input.version })
  if (sameVersion) {
    if (sameVersion.digest !== input.digest || sameVersion.descriptorDigest !== input.descriptorDigest) conflict("VERSION_ALREADY_PUBLISHED")
    return { uploadId: "", uploadUrl: "", alreadyPublished: true }
  }
  const versions = await listManagedReleaseVersions({ kind: input.kind, targetId })
  const highest = versions.map((item) => item.version).sort(compareVersion).at(-1)
  if (highest && compareVersion(input.version, highest) <= 0) conflict("VERSION_NOT_NEWER")
  const id = randomUUID()
  const stagedKey = `managed-releases/staging/${id}`
  const created = await createManagedReleaseUpload({
    id,
    idempotencyKey: input.idempotencyKey,
    requestFingerprint: fingerprint,
    kind: input.kind,
    ownerType: owner.ownerType,
    organizationId: owner.organizationId,
    templateId: input.kind === "template" ? targetId : null,
    blockPublicationId: input.kind === "block" ? targetId : null,
    slug: owner.slug,
    version: input.version,
    digest: input.digest,
    descriptorDigest: input.descriptorDigest,
    archiveSize: input.archiveSize,
    stagedKey,
    expiresAt: new Date(Date.now() + 15 * 60_000),
    createdBy: input.userId,
  })
  if (!created) {
    const raced = await findManagedReleaseUploadByKey({ userId: input.userId, idempotencyKey: input.idempotencyKey })
    if (!raced) conflict("IDEMPOTENCY_KEY_REUSED")
    return resumeUploadAttempt(raced, fingerprint)
  }
  return { uploadId: id, uploadUrl: await getManagedReleaseStorage().staging.createUploadUrl({ key: stagedKey, contentType: "application/gzip", expiresInSeconds: 300 }), alreadyPublished: false }
}

export async function finalizeManagedRelease(input: { uploadId: string; userId: string }) {
  const attempt = await findManagedReleaseUpload(input.uploadId)
  if (!attempt || attempt.createdBy !== input.userId || attempt.state !== "pending" || attempt.expiresAt <= new Date()) fail({ kind: "not-found" })
  const targetId = attempt.kind === "template" ? attempt.templateId : attempt.blockPublicationId
  if (!targetId) fail({ kind: "not-found" })
  await authorizeTarget(input.userId, { kind: attempt.kind, targetId, destination: attempt.organizationId ?? "deessejs" })
  const storage = getManagedReleaseStorage()
  return finalizeManagedReleaseUploadFromStaging({ upload: attempt, targetId, publishedBy: input.userId, staging: storage.staging, sealed: storage.sealed })
}

async function organizationScope(organizationSlug: string | undefined, userId: string | undefined) {
  if (!organizationSlug) return undefined
  if (!userId) fail({ kind: "unauthorized" })
  const organization = await findManagedReleaseOrganization({ userId, organizationSlug })
  if (!organization) fail({ kind: "not-found" })
  if (!(await hasOrganizationProEntitlement(userId, organization.id))) fail({ kind: "forbidden", message: "An active assigned Pro seat is required to access this organization release." })
  return organization.id
}

async function callerHasActivePro(userId: string | undefined, activeOrganizationId: string | null | undefined) {
  return userId && activeOrganizationId ? hasOrganizationProEntitlement(userId, activeOrganizationId) : false
}

function releaseIsVisible(row: ManagedReleaseListRow, hasPro: boolean, paidTemplateIds: Set<string>, paidBlockIds: Set<string>) {
  if (hasPro) return true
  if (row.kind === "template") return row.templateId !== null && !paidTemplateIds.has(row.templateId)
  return row.blockPublicationId !== null && !paidBlockIds.has(row.blockPublicationId)
}

export async function listManagedReleasesForCaller(input: { organizationSlug?: string; userId?: string; activeOrganizationId?: string | null }) {
  const organizationId = await organizationScope(input.organizationSlug, input.userId)
  const rows = await listManagedReleases(organizationId ? { organizationId } : {})
  const hasPro = await callerHasActivePro(input.userId, input.activeOrganizationId)
  const paidTemplateIds = new Set<string>()
  const paidBlockIds = new Set<string>()
  if (!hasPro && !organizationId) {
    const paid = await listPublicPaidManagedReleaseTargets()
    paid.templateIds.forEach((id) => paidTemplateIds.add(id))
    paid.blockPublicationIds.forEach((id) => paidBlockIds.add(id))
  }
  return { releases: rows.filter((row) => releaseIsVisible(row, hasPro, paidTemplateIds, paidBlockIds)).map(({ previewKey, ...row }) => ({ ...row, hasPreview: previewKey !== null })) }
}

async function managedResolutionRequirement(kind: "template" | "block", slug: string, ownerType: "platform" | "organization", organizationId?: string) {
  if (kind === "template") {
    const target = await findManagedTemplateReleaseRequirement({ slug, ownerType, ...(organizationId ? { organizationId } : {}) })
    return { required: ownerType === "organization" || target?.access === "paid" || target?.sourceType === "managed", paid: ownerType === "platform" && target?.access === "paid" }
  }
  const target = await findManagedBlockReleaseRequirement({ slug, ownerType, ...(organizationId ? { organizationId } : {}) })
  return { required: ownerType === "organization" || target?.access === "paid", paid: ownerType === "platform" && target?.access === "paid" }
}

export async function resolveManagedRelease(input: { kind: "template" | "block"; slug: string; organizationSlug?: string; version?: string; userId?: string; activeOrganizationId?: string | null }) {
  const ownerType = input.organizationSlug ? "organization" : "platform"
  const organizationId = await organizationScope(input.organizationSlug, input.userId)
  if (
    input.kind === "template" &&
    !(await findManagedTemplateReleaseRequirement({
      slug: input.slug,
      ownerType,
      ...(organizationId ? { organizationId } : {}),
    }))
  ) {
    return { release: null, requiresManaged: ownerType === "organization" }
  }
  const requirement = await managedResolutionRequirement(input.kind, input.slug, ownerType, organizationId)
  const hasPro = await callerHasActivePro(input.userId, input.activeOrganizationId)
  if (!organizationId && requirement.paid && !hasPro) {
    fail({ kind: "forbidden", message: "An active Pro seat is required to access this protected release." })
  }
  const rows = await listEligibleManagedReleases({ kind: input.kind, slug: input.slug, ownerType, ...(organizationId ? { organizationId } : {}), ...(input.version ? { version: input.version } : {}) })
  const ready = rows.filter((row) => row.status === "ready").sort((left, right) => compareVersion(right.version, left.version))
  const release = input.version ? ready.find((row) => row.version === input.version) : ready[0]
  if (!release) return { release: null, requiresManaged: requirement.required }
  if (release.ownerType === "platform") {
    const targetId = release.kind === "template" ? release.templateId : release.blockPublicationId
    if (!targetId) fail({ kind: "not-found" })
    await requireReleaseAccess({ kind: release.kind, targetId, userId: input.userId, activeOrganizationId: input.activeOrganizationId })
  }
  const sealed = getManagedReleaseStorage().sealed
  return {
    release: {
      id: release.id,
      kind: release.kind,
      slug: release.slug,
      version: release.version,
      digest: release.digest,
      downloadUrl: await sealed.createDownloadUrl({ key: release.archiveKey, expiresInSeconds: 300 }),
      preview: release.previewKey ? await sealed.createDownloadUrl({ key: release.previewKey, expiresInSeconds: 300 }) : null,
    },
    requiresManaged: requirement.required,
  }
}

async function requireReleaseAccess(input: {
  kind: "template" | "block"
  targetId: string
  userId: string | undefined
  activeOrganizationId: string | null | undefined
}) {
  const access = await getManagedReleaseTargetAccess({ kind: input.kind, targetId: input.targetId })
  if (access === "paid" && !(await callerHasActivePro(input.userId, input.activeOrganizationId))) {
    fail({ kind: "forbidden", message: "An active Pro seat is required to access this protected release." })
  }
}

export async function withdrawManagedRelease(input: { releaseId: string; userId: string }) {
  const release = await getManagedReleaseById(input.releaseId)
  if (!release || release.status !== "ready") fail({ kind: "not-found" })
  if (release.ownerType === "platform") {
    if (!(await isCurrentManagedReleaseAdmin(input.userId))) fail({ kind: "forbidden" })
  } else {
    if (!release.organizationId) fail({ kind: "not-found" })
    const role = await getManagedReleaseMemberRole({ userId: input.userId, organizationId: release.organizationId })
    if (!role || !hasManagingRole(role) || !(await hasOrganizationProEntitlement(input.userId, release.organizationId))) fail({ kind: "forbidden" })
  }
  const row = await withdrawManagedReleaseById({ releaseId: input.releaseId, withdrawnAt: new Date() })
  if (!row) fail({ kind: "not-found" })
  return row
}

export { ManagedReleaseArchiveValidationError, ManagedReleaseUploadExpiredError, ManagedReleaseVersionNotNewerError }
