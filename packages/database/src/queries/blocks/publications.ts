import type { BlockPublicationRecord } from "@/queries/blocks/catalog.js"
import { and, asc, eq } from "drizzle-orm"

import { db } from "@/client.js"

import { blockPublications, user } from "@/schema/index.js"

export async function listPendingBlockPublicationRows(): Promise<
  BlockPublicationRecord[]
> {
  return db
    .select()
    .from(blockPublications)
    .where(eq(blockPublications.reviewStatus, "pending"))
    .orderBy(asc(blockPublications.submittedAt))
}

export interface BlockPublicationApprovalTransaction {
  lockPending(publicationId: string): Promise<{ id: string; ownerType: string; organizationSlug: string | null; slug: string } | null>
  supersedeCurrent(organizationSlug: string, slug: string, publicationState: "superseded"): Promise<void>
  approve(input: { publicationId: string; reviewedBy: string; reviewedAt: Date; reviewReason: string | null; reviewStatus: "approved"; publicationState: "current" }): Promise<{ id: string } | undefined>
}

export async function withBlockPublicationApprovalTransaction<T>(work: (transaction: BlockPublicationApprovalTransaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => work({
    async lockPending(publicationId) {
      const [row] = await tx.select({ id: blockPublications.id, ownerType: blockPublications.ownerType, organizationSlug: blockPublications.organizationSlug, slug: blockPublications.slug }).from(blockPublications).where(and(eq(blockPublications.id, publicationId), eq(blockPublications.reviewStatus, "pending"))).for("update")
      return row ?? null
    },
    async supersedeCurrent(organizationSlug, slug, publicationState) {
      await tx.update(blockPublications).set({ publicationState }).where(and(eq(blockPublications.organizationSlug, organizationSlug), eq(blockPublications.slug, slug), eq(blockPublications.publicationState, "current")))
    },
    async approve(input) {
      const [row] = await tx.update(blockPublications).set({
        reviewStatus: input.reviewStatus,
        publicationState: input.publicationState,
        reviewedBy: input.reviewedBy,
        reviewedAt: input.reviewedAt,
        reviewReason: input.reviewReason,
      }).where(eq(blockPublications.id, input.publicationId)).returning({ id: blockPublications.id })
      return row
    },
  }))
}

export async function rejectBlockPublicationRow(input: {
  publicationId: string
  reviewedBy: string
  reviewedAt: Date
  reviewReason: string
  reviewStatus: "rejected"
}): Promise<{ id: string } | undefined> {
  const [row] = await db
    .update(blockPublications)
    .set({
      reviewStatus: input.reviewStatus,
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

export interface OfficialBlockPublicationTransaction {
  findUserRole(userId: string): Promise<string | null>
  create(input: {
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
    submittedBy: string
    reviewedBy: string
    reviewReason: string | null
    reviewStatus: "approved"
    publicationState: "current"
  }): Promise<
    | { kind: "conflict" }
    | { kind: "created"; row: { id: string; slug: string; name: string; sourceCommit: string } | undefined }
  >
}

export async function withOfficialBlockPublicationTransaction<T>(work: (transaction: OfficialBlockPublicationTransaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => work({
    async findUserRole(userId) {
      const [actor] = await tx.select({ role: user.role }).from(user).where(eq(user.id, userId)).limit(1)
      return actor?.role ?? null
    },
    async create(input) {
      const [existing] = await tx.select({ id: blockPublications.id }).from(blockPublications).where(and(eq(blockPublications.ownerType, "platform"), eq(blockPublications.slug, input.slug))).limit(1)
      if (existing) return { kind: "conflict" }
      const [row] = await tx.insert(blockPublications).values({
        ownerType: "platform",
        organizationId: null,
        organizationSlug: null,
        submittedBy: input.submittedBy,
        reviewedBy: input.reviewedBy,
        reviewedAt: input.reviewedAt,
        reviewReason: input.reviewReason,
        slug: input.slug,
        name: input.name,
        description: input.description,
        category: input.category,
        access: input.access,
        repositoryUrl: input.repositoryUrl,
        subdirectory: input.subdirectory,
        sourceCommit: input.sourceCommit,
        descriptor: input.descriptor,
        reviewStatus: input.reviewStatus,
        publicationState: input.publicationState,
      }).returning({ id: blockPublications.id, slug: blockPublications.slug, name: blockPublications.name, sourceCommit: blockPublications.sourceCommit })
      return { kind: "created", row }
    },
  }))
}
