import { targetIdCondition } from "@/internal/managed-releases/target-id-condition.js"
import type { ManagedReleaseRow } from "@/queries/managed-releases/lifecycle.js"
import { and, desc, eq, inArray, isNull, or } from "drizzle-orm"

import { db } from "@/client.js"

import { blockPublications, managedReleases, member, organization, templates, user } from "@/schema/index.js"

export async function findManagedReleaseTarget(input: {
  kind: "template" | "block"
  slug: string
  ownerType: "platform" | "organization"
  organizationSlug?: string
}) {
  if (input.kind === "template") {
    const [row] = input.ownerType === "platform"
      ? await db.select({ id: templates.id, organizationId: templates.organizationId }).from(templates).where(and(eq(templates.slug, input.slug), eq(templates.ownerType, "platform"), isNull(templates.archivedAt))).limit(1)
      : await db.select({ id: templates.id, organizationId: templates.organizationId }).from(templates).innerJoin(organization, eq(organization.id, templates.organizationId)).where(and(eq(templates.slug, input.slug), eq(templates.ownerType, "organization"), eq(organization.slug, input.organizationSlug ?? ""), isNull(templates.archivedAt))).limit(1)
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
    const [row] = await db.select({ slug: templates.slug, ownerType: templates.ownerType, organizationId: templates.organizationId }).from(templates).where(and(eq(templates.id, input.targetId), isNull(templates.archivedAt))).limit(1)
    return row ?? null
  }
  const [row] = await db.select({ access: templates.access, sourceType: templates.sourceType }).from(templates).where(and(eq(templates.slug, input.slug), eq(templates.ownerType, input.ownerType), input.organizationId ? eq(templates.organizationId, input.organizationId) : undefined, isNull(templates.archivedAt))).limit(1)
  return row ?? null
}

export async function findTemplateReleaseTargetById(targetId: string) {
  const [row] = await db.select({ slug: templates.slug, ownerType: templates.ownerType, organizationId: templates.organizationId }).from(templates).where(and(eq(templates.id, targetId), isNull(templates.archivedAt))).limit(1)
  return row ?? null
}

export async function findTemplateReleaseRequirement(input: {
  slug: string
  ownerType: "platform" | "organization"
  organizationId?: string
}) {
  const [row] = await db.select({ access: templates.access, sourceType: templates.sourceType }).from(templates).where(and(eq(templates.slug, input.slug), eq(templates.ownerType, input.ownerType), input.organizationId ? eq(templates.organizationId, input.organizationId) : undefined, isNull(templates.archivedAt))).limit(1)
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
    const [target] = await db.select({ access: templates.access, sourceType: templates.sourceType }).from(templates).where(and(eq(templates.slug, input.slug), eq(templates.ownerType, input.ownerType), input.organizationId ? eq(templates.organizationId, input.organizationId) : undefined, isNull(templates.archivedAt))).limit(1)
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
    const [target] = await db.select({ access: templates.access }).from(templates).where(and(eq(templates.id, input.targetId), isNull(templates.archivedAt))).limit(1)
    return target?.access
  }
  const [target] = await db.select({ access: blockPublications.access }).from(blockPublications).where(eq(blockPublications.id, input.targetId)).limit(1)
  return target?.access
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
