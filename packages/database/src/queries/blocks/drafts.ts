import { and, eq } from "drizzle-orm"

import { db } from "../../client.js"

import { blockPublications, member, organization } from "../../schema/index.js"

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
    publicationState: "private"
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
            publicationState: input.publicationState,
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
