import { and, asc, eq } from "drizzle-orm"
import { db } from "../client.js"
import { blockPublications, user } from "../schema/index.js"

export type BlockPublicationRecord = typeof blockPublications.$inferSelect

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
