import { and, eq } from "drizzle-orm"
import { db } from "../client.js"
import {
  managedReleaseUploads,
  managedReleases,
  member,
  organization,
  templateImageUploads,
  templatePublications,
  templateRepositorySnapshots,
  templates,
  user,
} from "../schema/index.js"

export type TemplateDeletionScope =
  | { templateId: string; ownerType: "platform" }
  | {
      templateId: string
      ownerType: "organization"
      organizationId: string
    }

export interface TemplateDeletionTransaction {
  isPlatformAdmin(userId: string): Promise<boolean>
  findOrganizationRole(userId: string, organizationId: string): Promise<string | null>
  inspectDraft(scope: TemplateDeletionScope): Promise<{
    sourceType: "github" | "managed"
    access: "free" | "paid"
    imageObjectId: string | null
    hasDependencies(): Promise<boolean>
  } | null>
  deleteDraft(scope: TemplateDeletionScope): Promise<string | null>
}

export async function withTemplateDeletionTransaction<T>(
  work: (transaction: TemplateDeletionTransaction) => Promise<T>
): Promise<T> {
  return db.transaction(async (tx) => {
    const transaction: TemplateDeletionTransaction = {
      async isPlatformAdmin(userId) {
        const [actor] = await tx
          .select({ id: user.id })
          .from(user)
          .where(and(eq(user.id, userId), eq(user.role, "admin")))
          .limit(1)
          .for("share")
        return actor !== undefined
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
          })
          .from(templates)
          .where(and(eq(templates.id, scope.templateId), ownerScope))
          .for("update")
          .limit(1)
        if (!template) return null
        return {
          sourceType: template.sourceType,
          access: template.access,
          imageObjectId: template.imageObjectId,
          async hasDependencies() {
            const [publication] = await tx
              .select({ id: templatePublications.id })
              .from(templatePublications)
              .where(eq(templatePublications.templateId, template.id))
              .limit(1)
            const [snapshot] = await tx
              .select({ templateId: templateRepositorySnapshots.templateId })
              .from(templateRepositorySnapshots)
              .where(eq(templateRepositorySnapshots.templateId, template.id))
              .limit(1)
            const [imageUpload] = await tx
              .select({ id: templateImageUploads.id })
              .from(templateImageUploads)
              .where(eq(templateImageUploads.templateId, template.id))
              .limit(1)
            const [releaseUpload] = await tx
              .select({ id: managedReleaseUploads.id })
              .from(managedReleaseUploads)
              .where(
                and(
                  eq(managedReleaseUploads.kind, "template"),
                  eq(managedReleaseUploads.templateId, template.id)
                )
              )
              .limit(1)
            const [release] = await tx
              .select({ id: managedReleases.id })
              .from(managedReleases)
              .where(
                and(
                  eq(managedReleases.kind, "template"),
                  eq(managedReleases.templateId, template.id)
                )
              )
              .limit(1)
            return Boolean(
              publication || snapshot || imageUpload || releaseUpload || release
            )
          },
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
          .where(and(eq(templates.id, scope.templateId), ownerScope))
          .returning({ id: templates.id })
        return deleted?.id ?? null
      },
    }
    return work(transaction)
  })
}
