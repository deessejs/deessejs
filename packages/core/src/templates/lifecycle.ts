import { hasManagingRole } from "@workspace/auth/organization/roles"
import { withTemplateDeletionTransaction, type TemplateDeletionTransaction } from "@workspace/database/queries/template/deletion"

export type TemplateDeleteScope =
  | { templateId: string; ownerType: "platform" }
  | {
      templateId: string
      ownerType: "organization"
      organizationId: string
    }

export type TemplateArchiveScope = TemplateDeleteScope

async function deleteDraftInTransaction(
  transaction: TemplateDeletionTransaction,
  scope: TemplateDeleteScope
): Promise<
  | { kind: "not-found" }
  | { kind: "unavailable" }
  | { kind: "deleted"; id: string }
> {
  const draft = await transaction.inspectDraft(scope)
  if (!draft) return { kind: "not-found" }
  if (
    draft.sourceType !== "managed" ||
    draft.access !== "free" ||
    draft.imageObjectId !== null ||
    (await draft.hasDependencies())
  ) {
    return { kind: "unavailable" }
  }
  const id = await transaction.deleteDraft(scope)
  return id ? { kind: "deleted", id } : { kind: "not-found" }
}

export async function deletePlatformTemplateDraft(input: {
  userId: string
  templateId: string
}) {
  return withTemplateDeletionTransaction(async (transaction) => {
    if ((await transaction.findPlatformRole(input.userId)) !== "admin") return { kind: "forbidden" as const }
    return deleteDraftInTransaction(transaction, {
      templateId: input.templateId,
      ownerType: "platform",
    })
  })
}

export async function deleteOrganizationTemplateDraft(input: {
  userId: string
  organizationId: string
  templateId: string
}) {
  return withTemplateDeletionTransaction(async (transaction) => {
    const role = await transaction.findOrganizationRole(
      input.userId,
      input.organizationId
    )
    if (!role || !hasManagingRole(role)) return { kind: "forbidden" as const }
    return deleteDraftInTransaction(transaction, {
      templateId: input.templateId,
      ownerType: "organization",
      organizationId: input.organizationId,
    })
  })
}

export async function archivePlatformTemplate(input: {
  userId: string
  templateId: string
}) {
  return withTemplateDeletionTransaction(async (transaction) => {
    if ((await transaction.findPlatformRole(input.userId)) !== "admin") {
      return { kind: "forbidden" as const }
    }
    const scope = { templateId: input.templateId, ownerType: "platform" as const }
    const template = await transaction.lockTemplateForArchive(scope)
    if (!template) return { kind: "not-found" as const }
    if (template.archivedAt) return { kind: "archived" as const, id: template.id }
    const id = await transaction.archiveTemplate({
      scope,
      userId: input.userId,
      archivedAt: new Date(),
    })
    return id ? { kind: "archived" as const, id } : { kind: "not-found" as const }
  })
}

export async function archiveOrganizationTemplate(input: {
  userId: string
  organizationId: string
  templateId: string
}) {
  return withTemplateDeletionTransaction(async (transaction) => {
    const role = await transaction.findOrganizationRole(
      input.userId,
      input.organizationId
    )
    if (!role || !hasManagingRole(role)) return { kind: "forbidden" as const }
    const scope = {
      templateId: input.templateId,
      ownerType: "organization" as const,
      organizationId: input.organizationId,
    }
    const template = await transaction.lockTemplateForArchive(scope)
    if (!template) return { kind: "not-found" as const }
    if (template.archivedAt) return { kind: "archived" as const, id: template.id }
    const archivedAt = new Date()
    await transaction.removeActivePublications({
      templateId: template.id,
      userId: input.userId,
      removedAt: archivedAt,
    })
    const id = await transaction.archiveTemplate({
      scope,
      userId: input.userId,
      archivedAt,
    })
    return id ? { kind: "archived" as const, id } : { kind: "not-found" as const }
  })
}
