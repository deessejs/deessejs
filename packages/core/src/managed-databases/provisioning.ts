import { randomUUID } from "node:crypto"
import {
  findManagedDatabaseCredential,
  findManagedDatabaseOperationById,
  findManagedDatabaseResourceAndOperation,
  recordManagedDatabaseProviderProject,
  setManagedDatabaseOperationStatus,
  setManagedDatabaseProvisioningNeedsReconciliation,
  setManagedDatabaseStatus,
  updateManagedDatabaseOperation,
  updateManagedDatabaseResource,
  upsertManagedDatabaseCredential,
} from "@/managed-databases/persistence.js"
import { decryptDatabaseUri, encryptDatabaseUri } from "@/managed-databases/secrets.js"
import { provisionNeonDatabase } from "@/managed-databases/neon.js"

export type ManagedDatabaseProvisioningInput = {
  id: string
  operationId: string
  projectId: string
  name: string
  regionId: string
  providerProjectId: string | null
  providerBranchId: string | null
  providerDatabaseName: string | null
  allowProviderCreate: boolean
}

export async function provisionManagedDatabase(
  input: ManagedDatabaseProvisioningInput
): Promise<
  | { kind: "failed" }
  | { kind: "missing" }
  | { kind: "ready"; resource: NonNullable<Awaited<ReturnType<typeof findManagedDatabaseResourceAndOperation>>["resource"]>; operation: NonNullable<Awaited<ReturnType<typeof findManagedDatabaseResourceAndOperation>>["operation"]> }
> {
  const now = new Date()
  await updateManagedDatabaseResource({ id: input.id, values: { status: "provisioning", updatedAt: now } })
  await updateManagedDatabaseOperation({ id: input.operationId, values: { status: "running", errorCode: null, safeErrorSummary: null, updatedAt: now } })

  try {
    const operation = await findManagedDatabaseOperationById(input.operationId)
    const ownerCredential = await findManagedDatabaseCredential({ databaseId: input.id, purpose: "owner" })
    const result = await provisionNeonDatabase({
      name: input.name,
      regionId: input.regionId,
      resourceId: input.id,
      allowCreate: input.allowProviderCreate,
      ...(input.providerProjectId
        ? {
            existing: {
              projectId: input.providerProjectId,
              branchId: input.providerBranchId ?? "",
              databaseName: input.providerDatabaseName ?? "neondb",
              ownerUri: ownerCredential
                ? decryptDatabaseUri(ownerCredential.encryptedUri)
                : "",
              ...(operation?.providerOperationId
                ? { operationId: operation.providerOperationId }
                : {}),
            },
          }
        : {}),
      onProjectCreated: async (created) => {
        await recordManagedDatabaseProviderProject({
          databaseId: input.id,
          operationId: input.operationId,
          projectId: created.projectId,
          branchId: created.branchId || null,
          databaseName: created.databaseName,
          ...(created.ownerUri
            ? { ownerCredential: { id: randomUUID(), encryptedUri: encryptDatabaseUri(created.ownerUri) } }
            : {}),
          ...(created.operationId ? { providerOperationId: created.operationId } : {}),
          updatedAt: new Date(),
        })
      },
    })
    const credentials = [
      { purpose: "owner", roleName: "provider-owner", uri: result.ownerUri },
      { purpose: "application", roleName: result.appRole, uri: result.appUri },
      { purpose: "application_unpooled", roleName: result.appRole, uri: result.appDirectUri },
      { purpose: "viewer", roleName: result.viewerRole, uri: result.viewerUri },
    ]
    for (const credential of credentials) {
      await upsertManagedDatabaseCredential({
        id: randomUUID(),
        databaseId: input.id,
        purpose: credential.purpose,
        roleName: credential.roleName,
        encryptedUri: encryptDatabaseUri(credential.uri),
      })
    }
    await setManagedDatabaseStatus({ databaseId: input.id, status: "ready", updatedAt: new Date() })
    await setManagedDatabaseOperationStatus({ operationId: input.operationId, status: "succeeded", updatedAt: new Date() })
  } catch {
    await setManagedDatabaseProvisioningNeedsReconciliation({
      databaseId: input.id,
      operationId: input.operationId,
      errorCode: "provisioning_uncertain",
      safeErrorSummary: "Retry Create to resume this Neon project.",
      updatedAt: new Date(),
    })
    return { kind: "failed" }
  }

  const { resource, operation } = await findManagedDatabaseResourceAndOperation({ databaseId: input.id, operationId: input.operationId })
  return resource && operation ? { kind: "ready", resource, operation } : { kind: "missing" }
}
