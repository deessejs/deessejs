import { and, desc, eq, inArray, lte, or } from "drizzle-orm"
import { db } from "../client.js"
import {
  blockPublications,
  managedReleaseUploads,
  managedReleases,
  member,
  organization,
  templates,
  user,
} from "../schema/index.js"

export type ManagedReleaseUploadRow = typeof managedReleaseUploads.$inferSelect
export type ManagedReleaseRow = typeof managedReleases.$inferSelect

const targetIdCondition = (kind: "template" | "block", targetId: string) =>
  kind === "template"
    ? eq(managedReleases.templateId, targetId)
    : eq(managedReleases.blockPublicationId, targetId)

export async function findManagedReleaseTarget(input: {
  kind: "template" | "block"
  slug: string
  ownerType: "platform" | "organization"
  organizationSlug?: string
}) {
  if (input.kind === "template") {
    const [row] = input.ownerType === "platform"
      ? await db.select({ id: templates.id, organizationId: templates.organizationId }).from(templates).where(and(eq(templates.slug, input.slug), eq(templates.ownerType, "platform"))).limit(1)
      : await db.select({ id: templates.id, organizationId: templates.organizationId }).from(templates).innerJoin(organization, eq(organization.id, templates.organizationId)).where(and(eq(templates.slug, input.slug), eq(templates.ownerType, "organization"), eq(organization.slug, input.organizationSlug ?? ""))).limit(1)
    return row?.id ?? null
  }
  if (input.ownerType === "platform") {
    const [row] = await db.select({ id: blockPublications.id }).from(blockPublications).where(and(eq(blockPublications.slug, input.slug), eq(blockPublications.ownerType, "platform"), eq(blockPublications.publicationState, "current"), eq(blockPublications.reviewStatus, "approved"))).limit(1)
    return row?.id ?? null
  }
  const [row] = await db.select({ id: blockPublications.id }).from(blockPublications).innerJoin(organization, eq(organization.id, blockPublications.organizationId)).where(and(eq(blockPublications.slug, input.slug), eq(blockPublications.ownerType, "organization"), eq(organization.slug, input.organizationSlug ?? ""), or(eq(blockPublications.publicationState, "private"), and(eq(blockPublications.publicationState, "current"), eq(blockPublications.reviewStatus, "approved"))))).orderBy(desc(blockPublications.submittedAt)).limit(1)
  return row?.id ?? null
}

export async function findPlatformUserRole(userId: string): Promise<string | null> {
  const [row] = await db.select({ role: user.role }).from(user).where(eq(user.id, userId)).limit(1)
  return row?.role ?? null
}

export async function findOrganizationMemberRole(input: {
  userId: string
  organizationId: string
}) {
  const [row] = await db.select({ role: member.role }).from(member).where(and(eq(member.userId, input.userId), eq(member.organizationId, input.organizationId))).limit(1)
  return row?.role ?? null
}

export async function findReleaseOrganizationForMember(input: {
  userId: string
  organizationSlug: string
}) {
  const [row] = await db.select({ id: organization.id }).from(organization).innerJoin(member, eq(member.organizationId, organization.id)).where(and(eq(organization.slug, input.organizationSlug), eq(member.userId, input.userId))).limit(1)
  return row ?? null
}

export async function findTemplateReleaseTarget(input:
  | { targetId: string; slug?: never; ownerType?: never; organizationId?: never }
  | { targetId?: never; slug: string; ownerType: "platform" | "organization"; organizationId?: string }
) {
  if (input.targetId !== undefined) {
    const [row] = await db.select({ slug: templates.slug, ownerType: templates.ownerType, organizationId: templates.organizationId }).from(templates).where(eq(templates.id, input.targetId)).limit(1)
    return row ?? null
  }
  const [row] = await db.select({ access: templates.access, sourceType: templates.sourceType }).from(templates).where(and(eq(templates.slug, input.slug), eq(templates.ownerType, input.ownerType), input.organizationId ? eq(templates.organizationId, input.organizationId) : undefined)).limit(1)
  return row ?? null
}

export async function findTemplateReleaseTargetById(targetId: string) {
  const [row] = await db.select({ slug: templates.slug, ownerType: templates.ownerType, organizationId: templates.organizationId }).from(templates).where(eq(templates.id, targetId)).limit(1)
  return row ?? null
}

export async function findTemplateReleaseRequirement(input: {
  slug: string
  ownerType: "platform" | "organization"
  organizationId?: string
}) {
  const [row] = await db.select({ access: templates.access, sourceType: templates.sourceType }).from(templates).where(and(eq(templates.slug, input.slug), eq(templates.ownerType, input.ownerType), input.organizationId ? eq(templates.organizationId, input.organizationId) : undefined)).limit(1)
  return row ?? null
}

export async function findBlockReleaseTargetById(targetId: string) {
  const [row] = await db.select({ slug: blockPublications.slug, ownerType: blockPublications.ownerType, organizationId: blockPublications.organizationId, publicationState: blockPublications.publicationState, reviewStatus: blockPublications.reviewStatus }).from(blockPublications).where(eq(blockPublications.id, targetId)).limit(1)
  return row ?? null
}

export async function findBlockReleaseRequirement(input: {
  slug: string
  ownerType: "platform" | "organization"
  organizationId?: string
}) {
  const [row] = await db.select({ access: blockPublications.access }).from(blockPublications).where(and(eq(blockPublications.slug, input.slug), eq(blockPublications.ownerType, input.ownerType), input.organizationId ? eq(blockPublications.organizationId, input.organizationId) : undefined, input.ownerType === "platform" ? eq(blockPublications.publicationState, "current") : undefined)).orderBy(desc(blockPublications.submittedAt)).limit(1)
  return row ?? null
}

export async function findOrganizationReleaseDestination(input: {
  organizationId: string
  destination: string
}) {
  const [row] = await db.select({ id: organization.id }).from(organization).where(and(eq(organization.id, input.organizationId), input.destination === input.organizationId ? undefined : eq(organization.slug, input.destination))).limit(1)
  return row ?? null
}

export async function findBlockReleaseTarget(input:
  | { targetId: string; slug?: never; ownerType?: never; organizationId?: never }
  | { targetId?: never; slug: string; ownerType: "platform" | "organization"; organizationId?: string }
) {
  if (input.targetId !== undefined) {
    const [row] = await db.select({ slug: blockPublications.slug, ownerType: blockPublications.ownerType, organizationId: blockPublications.organizationId, publicationState: blockPublications.publicationState, reviewStatus: blockPublications.reviewStatus }).from(blockPublications).where(eq(blockPublications.id, input.targetId)).limit(1)
    return row ?? null
  }
  const [row] = await db.select({ access: blockPublications.access }).from(blockPublications).where(and(eq(blockPublications.slug, input.slug), eq(blockPublications.ownerType, input.ownerType), input.organizationId ? eq(blockPublications.organizationId, input.organizationId) : undefined, input.ownerType === "platform" ? eq(blockPublications.publicationState, "current") : undefined)).orderBy(desc(blockPublications.submittedAt)).limit(1)
  return row ?? null
}

export async function findReleaseTargetByVersion(input: {
  kind: "template" | "block"
  targetId: string
  version: string
}) {
  const [row] = await db.select({ digest: managedReleases.digest, descriptorDigest: managedReleases.descriptorDigest }).from(managedReleases).where(and(targetIdCondition(input.kind, input.targetId), eq(managedReleases.version, input.version))).limit(1)
  return row ?? null
}

export async function listReleaseTargetVersions(input: {
  kind: "template" | "block"
  targetId: string
}) {
  return db.select({ version: managedReleases.version }).from(managedReleases).where(targetIdCondition(input.kind, input.targetId))
}

export async function findReleaseUploadByIdempotency(input: {
  userId: string
  idempotencyKey: string
}): Promise<ManagedReleaseUploadRow | null> {
  const [row] = await db.select().from(managedReleaseUploads).where(and(eq(managedReleaseUploads.createdBy, input.userId), eq(managedReleaseUploads.idempotencyKey, input.idempotencyKey))).limit(1)
  return row ?? null
}

export async function findReleaseUploadById(id: string): Promise<ManagedReleaseUploadRow | null> {
  const [row] = await db.select().from(managedReleaseUploads).where(eq(managedReleaseUploads.id, id)).limit(1)
  return row ?? null
}

export async function insertReleaseUploadAttempt(input: {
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
  const [row] = await db.insert(managedReleaseUploads).values(input)
    .onConflictDoNothing({ target: [managedReleaseUploads.createdBy, managedReleaseUploads.idempotencyKey] })
    .returning({ id: managedReleaseUploads.id })
  return row !== undefined
}

export async function markReleaseUploadFailed(id: string): Promise<void> {
  await db.update(managedReleaseUploads).set({ state: "failed" }).where(and(eq(managedReleaseUploads.id, id), eq(managedReleaseUploads.state, "pending")))
}

export async function listManagedReleaseRows(input: {
  organizationId?: string
}) {
  return db.select({
    id: managedReleases.id,
    kind: managedReleases.kind,
    ownerType: managedReleases.ownerType,
    organizationId: managedReleases.organizationId,
    slug: managedReleases.slug,
    version: managedReleases.version,
    digest: managedReleases.digest,
    status: managedReleases.status,
    previewKey: managedReleases.previewKey,
    templateId: managedReleases.templateId,
    blockPublicationId: managedReleases.blockPublicationId,
  }).from(managedReleases).where(and(
    eq(managedReleases.status, "ready"),
    input.organizationId
      ? eq(managedReleases.organizationId, input.organizationId)
      : eq(managedReleases.ownerType, "platform")
  )).orderBy(desc(managedReleases.createdAt))
}

export async function listPaidManagedReleaseTargets() {
  const paidTemplateRows = await db.select({ id: templates.id }).from(templates).where(eq(templates.access, "paid"))
  const paidBlockRows = await db.select({ id: blockPublications.id }).from(blockPublications).where(eq(blockPublications.access, "paid"))
  return {
    templateIds: paidTemplateRows.map((row) => row.id),
    blockPublicationIds: paidBlockRows.map((row) => row.id),
  }
}

export async function findManagedResolutionTarget(input: {
  kind: "template" | "block"
  slug: string
  ownerType: "platform" | "organization"
  organizationId?: string
}) {
  if (input.kind === "template") {
    const [target] = await db.select({ access: templates.access, sourceType: templates.sourceType }).from(templates).where(and(eq(templates.slug, input.slug), eq(templates.ownerType, input.ownerType), input.organizationId ? eq(templates.organizationId, input.organizationId) : undefined)).limit(1)
    return target ?? null
  }
  const [target] = await db.select({ access: blockPublications.access }).from(blockPublications).where(and(eq(blockPublications.slug, input.slug), eq(blockPublications.ownerType, input.ownerType), input.organizationId ? eq(blockPublications.organizationId, input.organizationId) : undefined, input.ownerType === "platform" ? eq(blockPublications.publicationState, "current") : undefined)).orderBy(desc(blockPublications.submittedAt)).limit(1)
  return target ?? null
}

export async function listEligibleManagedReleaseRows(input: {
  kind: "template" | "block"
  slug: string
  ownerType: "platform" | "organization"
  organizationId?: string
  version?: string
}): Promise<ManagedReleaseRow[]> {
  return db.select().from(managedReleases).where(and(
    eq(managedReleases.kind, input.kind),
    eq(managedReleases.slug, input.slug),
    eq(managedReleases.ownerType, input.ownerType),
    input.organizationId
      ? eq(managedReleases.organizationId, input.organizationId)
      : eq(managedReleases.status, "ready"),
    input.version ? eq(managedReleases.version, input.version) : undefined
  )).orderBy(desc(managedReleases.createdAt))
}

export async function findManagedReleaseTargetAccess(input: {
  kind: "template" | "block"
  targetId: string
}) {
  if (input.kind === "template") {
    const [target] = await db.select({ access: templates.access }).from(templates).where(eq(templates.id, input.targetId)).limit(1)
    return target?.access
  }
  const [target] = await db.select({ access: blockPublications.access }).from(blockPublications).where(eq(blockPublications.id, input.targetId)).limit(1)
  return target?.access
}

export async function findManagedReleaseById(id: string): Promise<ManagedReleaseRow | null> {
  const [row] = await db.select().from(managedReleases).where(eq(managedReleases.id, id)).limit(1)
  return row ?? null
}

export async function withdrawManagedRelease(input: {
  releaseId: string
  withdrawnAt: Date
}): Promise<{ id: string } | null> {
  const [row] = await db.update(managedReleases).set({ status: "withdrawn", withdrawnAt: input.withdrawnAt }).where(and(eq(managedReleases.id, input.releaseId), eq(managedReleases.status, "ready"))).returning({ id: managedReleases.id })
  return row ?? null
}

export interface ManagedReleaseFinalizationTransaction {
  lockUpload(id: string): Promise<ManagedReleaseUploadRow | null>
  markSealing(id: string, fence: number): Promise<void>
  lockTarget(kind: "template" | "block", targetId: string): Promise<void>
  listVersions(kind: "template" | "block", targetId: string): Promise<string[]>
  markFailed(id: string): Promise<void>
  insertRelease(input: {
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
  }): Promise<Pick<ManagedReleaseRow, "id" | "slug" | "version" | "digest" | "createdAt"> | null>
  markCompleted(id: string): Promise<void>
}

export async function withManagedReleaseFinalizationTransaction<T>(
  work: (transaction: ManagedReleaseFinalizationTransaction) => Promise<T>
): Promise<T> {
  return db.transaction(async (tx) => {
    const transaction: ManagedReleaseFinalizationTransaction = {
      async lockUpload(id) {
        const [row] = await tx.select().from(managedReleaseUploads).where(eq(managedReleaseUploads.id, id)).for("update").limit(1)
        return row ?? null
      },
      async markSealing(id, fence) {
        await tx.update(managedReleaseUploads).set({ state: "sealing", fence }).where(eq(managedReleaseUploads.id, id))
      },
      async lockTarget(kind, targetId) {
        if (kind === "template") {
          await tx.select({ id: templates.id }).from(templates).where(eq(templates.id, targetId)).for("update").limit(1)
        } else {
          await tx.select({ id: blockPublications.id }).from(blockPublications).where(eq(blockPublications.id, targetId)).for("update").limit(1)
        }
      },
      async listVersions(kind, targetId) {
        const rows = await tx.select({ version: managedReleases.version }).from(managedReleases).where(targetIdCondition(kind, targetId))
        return rows.map((row) => row.version)
      },
      async markFailed(id) {
        await tx.update(managedReleaseUploads).set({ state: "failed" }).where(eq(managedReleaseUploads.id, id))
      },
      async insertRelease(input) {
        const [row] = await tx.insert(managedReleases).values(input).returning({ id: managedReleases.id, slug: managedReleases.slug, version: managedReleases.version, digest: managedReleases.digest, createdAt: managedReleases.createdAt })
        return row ?? null
      },
      async markCompleted(id) {
        await tx.update(managedReleaseUploads).set({ state: "completed" }).where(eq(managedReleaseUploads.id, id))
      },
    }
    return work(transaction)
  })
}

export async function listManagedReleaseUploadCleanupCandidates(
  now: Date,
  limit: number
): Promise<Array<{ id: string }>> {
  return db
    .select({ id: managedReleaseUploads.id })
    .from(managedReleaseUploads)
    .where(or(
      eq(managedReleaseUploads.state, "expired"),
      and(eq(managedReleaseUploads.state, "pending"), lte(managedReleaseUploads.expiresAt, now))
    ))
    .limit(limit)
}

export async function markExpiredManagedReleaseUploads(input: {
  ids: string[]
  now: Date
}): Promise<void> {
  await db
    .update(managedReleaseUploads)
    .set({ state: "expired" })
    .where(and(
      inArray(managedReleaseUploads.id, input.ids),
      eq(managedReleaseUploads.state, "pending"),
      lte(managedReleaseUploads.expiresAt, input.now)
    ))
}

export async function listExpiredManagedReleaseUploads(
  ids: string[]
): Promise<Array<{ id: string; stagedKey: string }>> {
  return db
    .select({ id: managedReleaseUploads.id, stagedKey: managedReleaseUploads.stagedKey })
    .from(managedReleaseUploads)
    .where(and(
      inArray(managedReleaseUploads.id, ids),
      eq(managedReleaseUploads.state, "expired")
    ))
}

export async function deleteManagedReleaseUploads(ids: string[]): Promise<void> {
  await db
    .delete(managedReleaseUploads)
    .where(inArray(managedReleaseUploads.id, ids))
}

export async function listReadyManagedTemplateReleases(templateIds: string[]) {
  return db
    .select({
      templateId: managedReleases.templateId,
      previewKey: managedReleases.previewKey,
      createdAt: managedReleases.createdAt,
    })
    .from(managedReleases)
    .where(and(
      inArray(managedReleases.templateId, templateIds),
      eq(managedReleases.kind, "template"),
      eq(managedReleases.status, "ready")
    ))
    .orderBy(desc(managedReleases.createdAt))
}
