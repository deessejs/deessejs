import { and, eq } from "drizzle-orm"
import {
  db,
  managedReleaseUploads,
  managedReleases,
  templateImageUploads,
  templatePublications,
  templateRepositorySnapshots,
  templates,
} from "@workspace/database"

type TemplateTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

export type TemplateDeleteScope =
  | { templateId: string; ownerType: "platform" }
  | { templateId: string; ownerType: "organization"; organizationId: string }

export class TemplateDeleteUnavailableError extends Error {
  constructor() {
    super("TEMPLATE_DELETE_UNAVAILABLE")
    this.name = "TemplateDeleteUnavailableError"
  }
}

/**
 * Permanently remove only an isolated managed draft. The caller owns
 * authorization; this function enforces the lifecycle and data dependencies
 * shared by organization and platform entry points.
 */
export async function deleteUnreferencedTemplateDraft(
  tx: TemplateTransaction,
  scope: TemplateDeleteScope
): Promise<string | null> {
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
  if (
    template.sourceType !== "managed" ||
    template.access !== "free" ||
    template.imageObjectId !== null
  ) {
    throw new TemplateDeleteUnavailableError()
  }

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

  if (
    [publication, snapshot, imageUpload, releaseUpload, release].some(Boolean)
  ) {
    throw new TemplateDeleteUnavailableError()
  }

  const [deleted] = await tx
    .delete(templates)
    .where(and(eq(templates.id, template.id), ownerScope))
    .returning({ id: templates.id })

  return deleted?.id ?? null
}
