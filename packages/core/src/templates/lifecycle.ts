import { hasManagingRole } from "@workspace/auth/organization/roles"
import {
  withTemplateDeletionTransaction,
  type TemplateDeletionTransaction,
} from "@workspace/database/queries/template-deletion"

export type TemplateDeleteScope =
  | { templateId: string; ownerType: "platform" }
  | {
      templateId: string
      ownerType: "organization"
      organizationId: string
    }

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
