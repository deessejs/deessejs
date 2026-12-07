import { and, asc, desc, eq, or } from "drizzle-orm"
import { db } from "../client.js"
import { blockPublications, member, organization, user } from "../schema/index.js"

export type BlockPublicationRecord = typeof blockPublications.$inferSelect

const publicBlockProjection = {
  id: blockPublications.id,
  ownerType: blockPublications.ownerType,
  organizationSlug: blockPublications.organizationSlug,
  slug: blockPublications.slug,
  name: blockPublications.name,
  description: blockPublications.description,
  category: blockPublications.category,
  repositoryUrl: blockPublications.repositoryUrl,
  subdirectory: blockPublications.subdirectory,
  sourceCommit: blockPublications.sourceCommit,
  descriptor: blockPublications.descriptor,
}

export async function listPublishedBlockRows(hasPro: boolean) {
  return db
    .select(publicBlockProjection)
    .from(blockPublications)
    .where(
      and(
        eq(blockPublications.reviewStatus, "approved"),
        eq(blockPublications.publicationState, "current"),
        ...(hasPro
          ? []
          : [
              or(
                eq(blockPublications.ownerType, "organization"),
                eq(blockPublications.access, "free")
              ),
            ])
      )
    )
    .orderBy(asc(blockPublications.category), asc(blockPublications.name))
}

export async function findPublishedBlockRow(input: {
  organizationSlug: string
  slug: string
  hasPro: boolean
}) {
  const ownerFilter =
    input.organizationSlug === "official"
      ? eq(blockPublications.ownerType, "platform")
      : and(
          eq(blockPublications.ownerType, "organization"),
          eq(blockPublications.organizationSlug, input.organizationSlug)
        )
  const [row] = await db
    .select(publicBlockProjection)
    .from(blockPublications)
    .where(
      and(
        ownerFilter,
        eq(blockPublications.slug, input.slug),
        eq(blockPublications.reviewStatus, "approved"),
        eq(blockPublications.publicationState, "current"),
        ...(input.hasPro || input.organizationSlug !== "official"
          ? []
          : [eq(blockPublications.access, "free")])
      )
    )
    .limit(1)
  return row ?? null
}

export async function listPendingBlockPublicationRows(): Promise<
  BlockPublicationRecord[]
> {
  return db
    .select()
    .from(blockPublications)
    .where(eq(blockPublications.reviewStatus, "pending"))
    .orderBy(asc(blockPublications.submittedAt))
}

export async function approveBlockPublicationRow(input: {
  publicationId: string
  reviewedBy: string
  reviewedAt: Date
  reviewReason: string | null
}): Promise<
  | { kind: "not-pending" }
  | { kind: "invalid-owner" }
  | { kind: "approved"; row: { id: string } | undefined }
> {
  return db.transaction(async (tx) => {
    const [pending] = await tx
      .select()
      .from(blockPublications)
      .where(
        and(
          eq(blockPublications.id, input.publicationId),
          eq(blockPublications.reviewStatus, "pending")
        )
      )
      .for("update")
    if (!pending) return { kind: "not-pending" }
    if (pending.ownerType !== "organization" || !pending.organizationSlug) {
      return { kind: "invalid-owner" }
    }
    await tx
      .update(blockPublications)
      .set({ publicationState: "superseded" })
      .where(
        and(
          eq(blockPublications.organizationSlug, pending.organizationSlug),
          eq(blockPublications.slug, pending.slug),
          eq(blockPublications.publicationState, "current")
        )
      )
    const [row] = await tx
      .update(blockPublications)
      .set({
        reviewStatus: "approved",
        publicationState: "current",
        reviewedBy: input.reviewedBy,
        reviewedAt: input.reviewedAt,
        reviewReason: input.reviewReason,
      })
      .where(eq(blockPublications.id, pending.id))
      .returning({ id: blockPublications.id })
    return { kind: "approved", row }
  })
}

export async function rejectBlockPublicationRow(input: {
  publicationId: string
  reviewedBy: string
  reviewedAt: Date
  reviewReason: string
}): Promise<{ id: string } | undefined> {
  const [row] = await db
    .update(blockPublications)
    .set({
      reviewStatus: "rejected",
      reviewedBy: input.reviewedBy,
      reviewedAt: input.reviewedAt,
      reviewReason: input.reviewReason,
    })
    .where(
      and(
        eq(blockPublications.id, input.publicationId),
        eq(blockPublications.reviewStatus, "pending")
      )
    )
    .returning({ id: blockPublications.id })
  return row
}

export async function listOfficialBlockPublicationRows(): Promise<
  BlockPublicationRecord[]
> {
  return db
    .select()
    .from(blockPublications)
    .where(
      and(
        eq(blockPublications.ownerType, "platform"),
        eq(blockPublications.publicationState, "current"),
        eq(blockPublications.reviewStatus, "approved")
      )
    )
    .orderBy(asc(blockPublications.category), asc(blockPublications.name))
}

export async function listOrganizationBlockPublicationRows(
  organizationId: string
): Promise<BlockPublicationRecord[]> {
  return db
    .select()
    .from(blockPublications)
    .where(eq(blockPublications.organizationId, organizationId))
    .orderBy(desc(blockPublications.submittedAt))
}

export async function findOrganizationBlockPublicationRow(input: {
  blockId: string
  organizationId: string
}): Promise<BlockPublicationRecord | null> {
  const [row] = await db
    .select()
    .from(blockPublications)
    .where(
      and(
        eq(blockPublications.id, input.blockId),
        eq(blockPublications.organizationId, input.organizationId)
      )
    )
  return row ?? null
}

export interface OrganizationBlockDraftTransaction {
  findManagingRole(userId: string, organizationId: string): Promise<string | null>
  insertDraft(input: {
    organizationId: string
    organizationSlug: string
    submittedBy: string
    slug: string
    name: string
    description: string
    category: string
    repositoryUrl: string
    subdirectory: string
    sourceCommit: string
    descriptor: string
    reviewStatus: "draft" | "pending"
  }): Promise<{ id: string; sourceCommit: string } | undefined>
}

export async function withOrganizationBlockDraftTransaction<T>(
  work: (transaction: OrganizationBlockDraftTransaction) => Promise<T>
): Promise<T> {
  return db.transaction(async (tx) => {
    const transaction: OrganizationBlockDraftTransaction = {
      async findManagingRole(userId, organizationId) {
        const [actor] = await tx
          .select({ role: member.role })
          .from(member)
          .innerJoin(organization, eq(member.organizationId, organization.id))
          .where(
            and(
              eq(member.userId, userId),
              eq(organization.id, organizationId)
            )
          )
          .limit(1)
        return actor?.role ?? null
      },
      async insertDraft(input) {
        const [row] = await tx
          .insert(blockPublications)
          .values({
            organizationId: input.organizationId,
            organizationSlug: input.organizationSlug,
            submittedBy: input.submittedBy,
            slug: input.slug,
            name: input.name,
            description: input.description,
            category: input.category,
            repositoryUrl: input.repositoryUrl,
            subdirectory: input.subdirectory,
            sourceCommit: input.sourceCommit,
            descriptor: input.descriptor,
            reviewStatus: input.reviewStatus,
            publicationState: "private",
          })
          .returning({
            id: blockPublications.id,
            sourceCommit: blockPublications.sourceCommit,
          })
        return row
      },
    }
    return work(transaction)
  })
}

export async function insertOfficialBlockPublicationRow(input: {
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
}): Promise<
  | { kind: "forbidden" }
  | { kind: "conflict" }
  | {
      kind: "created"
      row:
        | { id: string; slug: string; name: string; sourceCommit: string }
        | undefined
    }
> {
  return db.transaction(async (tx) => {
    const [actor] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, input.userId), eq(user.role, "admin")))
      .limit(1)
    if (!actor) return { kind: "forbidden" }
    const [existing] = await tx
      .select({ id: blockPublications.id })
      .from(blockPublications)
      .where(
        and(
          eq(blockPublications.ownerType, "platform"),
          eq(blockPublications.slug, input.slug)
        )
      )
      .limit(1)
    if (existing) return { kind: "conflict" }
    const [row] = await tx
      .insert(blockPublications)
      .values({
        ownerType: "platform",
        organizationId: null,
        organizationSlug: null,
        submittedBy: actor.id,
        reviewedBy: actor.id,
        reviewedAt: input.reviewedAt,
        reviewReason: null,
        slug: input.slug,
        name: input.name,
        description: input.description,
        category: input.category,
        access: input.access,
        repositoryUrl: input.repositoryUrl,
        subdirectory: input.subdirectory,
        sourceCommit: input.sourceCommit,
        descriptor: input.descriptor,
        reviewStatus: "approved",
        publicationState: "current",
      })
      .returning({
        id: blockPublications.id,
        slug: blockPublications.slug,
        name: blockPublications.name,
        sourceCommit: blockPublications.sourceCommit,
      })
    return { kind: "created", row }
  })
}
