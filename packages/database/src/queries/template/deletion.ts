import { and, eq, isNull } from "drizzle-orm"

import { db } from "../../client.js"

import { managedReleaseUploads, managedReleases, member, organization, templateImageUploads, templatePublications, templateRepositorySnapshots, templates, user } from "../../schema/index.js"

export type TemplateDeletionScope =
  | { templateId: string; ownerType: "platform" }
  | {
      templateId: string
      ownerType: "organization"
      organizationId: string
    }

export interface TemplateDeletionTransaction {
  findPlatformRole(userId: string): Promise<string | null>
  findOrganizationRole(userId: string, organizationId: string): Promise<string | null>
  inspectDraft(scope: TemplateDeletionScope): Promise<{
    sourceType: "github" | "managed"
    access: "free" | "paid"
    imageObjectId: string | null
    hasDependencies(): Promise<boolean>
  } | null>
  deleteDraft(scope: TemplateDeletionScope): Promise<string | null>
  lockTemplateForArchive(scope: TemplateDeletionScope): Promise<{
    id: string
    archivedAt: Date | null
  } | null>
  archiveTemplate(input: {
    scope: TemplateDeletionScope
    userId: string
    archivedAt: Date
  }): Promise<string | null>
  removeActivePublications(input: {
    templateId: string
    userId: string
    removedAt: Date
  }): Promise<void>
}

async function hasTemplateDependencies(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  templateId: string
): Promise<boolean> {
  const [publication] = await tx
    .select({ id: templatePublications.id })
    .from(templatePublications)
    .where(eq(templatePublications.templateId, templateId))
    .limit(1)
  const [snapshot] = await tx
    .select({ templateId: templateRepositorySnapshots.templateId })
    .from(templateRepositorySnapshots)
    .where(eq(templateRepositorySnapshots.templateId, templateId))
    .limit(1)
  const [imageUpload] = await tx
    .select({ id: templateImageUploads.id })
    .from(templateImageUploads)
    .where(eq(templateImageUploads.templateId, templateId))
    .limit(1)
  const [releaseUpload] = await tx
    .select({ id: managedReleaseUploads.id })
    .from(managedReleaseUploads)
    .where(
      and(
        eq(managedReleaseUploads.kind, "template"),
        eq(managedReleaseUploads.templateId, templateId)
      )
    )
    .limit(1)
  const [release] = await tx
    .select({ id: managedReleases.id })
    .from(managedReleases)
    .where(
      and(
        eq(managedReleases.kind, "template"),
        eq(managedReleases.templateId, templateId)
      )
    )
    .limit(1)
  return [publication, snapshot, imageUpload, releaseUpload, release].some(
    (dependency) => dependency !== undefined
  )
}

export async function withTemplateDeletionTransaction<T>(
  work: (transaction: TemplateDeletionTransaction) => Promise<T>
): Promise<T> {
  return db.transaction(async (tx) => {
    const transaction: TemplateDeletionTransaction = {
      async findPlatformRole(userId) {
        const [actor] = await tx
          .select({ role: user.role })
          .from(user)
          .where(eq(user.id, userId))
          .limit(1)
          .for("share")
        return actor?.role ?? null
      },
      async findOrganizationRole(userId, organizationId) {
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
          .for("share", { of: member })
        return actor?.role ?? null
      },
      async inspectDraft(scope) {
        const ownerScope =
          scope.ownerType === "organization"
            ? and(
                eq(templates.ownerType, scope.ownerType),
                eq(templates.organizationId, scope.organizationId)
              )
            : eq(templates.ownerType, scope.ownerType)
        const [template] = await tx
          .select({
            id: templates.id,
            sourceType: templates.sourceType,
            access: templates.access,
            imageObjectId: templates.imageObjectId,
            archivedAt: templates.archivedAt,
          })
          .from(templates)
          .where(and(eq(templates.id, scope.templateId), ownerScope))
          .for("update")
          .limit(1)
        if (!template || template.archivedAt !== null) return null
        return {
          sourceType: template.sourceType,
          access: template.access,
          imageObjectId: template.imageObjectId,
          hasDependencies: () => hasTemplateDependencies(tx, template.id),
        }
      },
      async deleteDraft(scope) {
        const ownerScope =
          scope.ownerType === "organization"
            ? and(
                eq(templates.ownerType, scope.ownerType),
                eq(templates.organizationId, scope.organizationId)
              )
            : eq(templates.ownerType, scope.ownerType)
        const [deleted] = await tx
          .delete(templates)
          .where(and(eq(templates.id, scope.templateId), ownerScope, isNull(templates.archivedAt)))
          .returning({ id: templates.id })
        return deleted?.id ?? null
      },
      async lockTemplateForArchive(scope) {
        const ownerScope =
          scope.ownerType === "organization"
            ? and(
                eq(templates.ownerType, scope.ownerType),
                eq(templates.organizationId, scope.organizationId)
              )
            : eq(templates.ownerType, scope.ownerType)
        const [template] = await tx
          .select({ id: templates.id, archivedAt: templates.archivedAt })
          .from(templates)
          .where(and(eq(templates.id, scope.templateId), ownerScope))
          .for("update")
          .limit(1)
        return template ?? null
      },
      async archiveTemplate({ scope, userId, archivedAt }) {
        const ownerScope =
          scope.ownerType === "organization"
            ? and(
                eq(templates.ownerType, scope.ownerType),
                eq(templates.organizationId, scope.organizationId)
              )
            : eq(templates.ownerType, scope.ownerType)
        const [archived] = await tx
          .update(templates)
          .set({ archivedAt, archivedBy: userId })
          .where(
            and(
              eq(templates.id, scope.templateId),
              ownerScope,
              isNull(templates.archivedAt)
            )
          )
          .returning({ id: templates.id })
        return archived?.id ?? null
      },
      async removeActivePublications({ templateId, userId, removedAt }) {
        await tx
          .update(templatePublications)
          .set({
            publicationState: "removed",
            removedBy: userId,
            removedAt,
            removalReason: "Template deleted by an organization manager.",
          })
          .where(
            and(
              eq(templatePublications.templateId, templateId),
              eq(templatePublications.reviewStatus, "approved"),
              eq(templatePublications.publicationState, "current")
            )
          )
        await tx
          .update(templatePublications)
          .set({ reviewStatus: "withdrawn" })
          .where(
            and(
              eq(templatePublications.templateId, templateId),
              eq(templatePublications.reviewStatus, "pending")
            )
          )
      },
    }
    return work(transaction)
  })
}
