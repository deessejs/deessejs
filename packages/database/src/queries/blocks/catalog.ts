import { and, asc, desc, eq, or } from "drizzle-orm"

import { db } from "../../client.js"

import { blockPublications } from "../../schema/index.js"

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

export async function listPublishedBlockRows(input: {
  platformAccess: "all" | "free"
  organizationAccess: "all" | "free"
}) {
  return db
    .select(publicBlockProjection)
    .from(blockPublications)
    .where(
      and(
        eq(blockPublications.reviewStatus, "approved"),
        eq(blockPublications.publicationState, "current"),
        or(
          and(
            eq(blockPublications.ownerType, "platform"),
            ...(input.platformAccess === "free" ? [eq(blockPublications.access, "free")] : [])
          ),
          and(
            eq(blockPublications.ownerType, "organization"),
            ...(input.organizationAccess === "free" ? [eq(blockPublications.access, "free")] : [])
          )
        )
      )
    )
    .orderBy(asc(blockPublications.category), asc(blockPublications.name))
}

export async function findPublishedBlockRow(input: {
  ownerType: "platform" | "organization"
  organizationSlug?: string
  slug: string
  access: "all" | "free"
}) {
  const ownerFilter = input.ownerType === "platform"
    ? eq(blockPublications.ownerType, "platform")
    : and(
        eq(blockPublications.ownerType, "organization"),
        eq(blockPublications.organizationSlug, input.organizationSlug ?? "")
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
        ...(input.access === "free" ? [eq(blockPublications.access, "free")] : [])
      )
    )
    .limit(1)
  return row ?? null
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
