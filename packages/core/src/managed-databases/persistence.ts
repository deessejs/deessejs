import {
  abandonManagedDatabaseRestore as abandonManagedDatabaseRestoreRow,
  claimManagedDatabaseRestore as claimManagedDatabaseRestoreRow,
  completeManagedDatabaseRestore as completeManagedDatabaseRestoreRows,
  ManagedDatabaseRestoreCompletionConflictError as DatabaseRestoreCompletionConflictError,
  createManagedDatabaseOperation as createManagedDatabaseOperationRow,
  createManagedDatabaseIntent as createManagedDatabaseIntentRows,
  expireManagedDatabaseRestore as expireManagedDatabaseRestoreRows,
  findLatestManagedDatabaseOperation as findLatestManagedDatabaseOperationRow,
  findManagedDatabaseCreateOperation as findManagedDatabaseCreateOperationRow,
  getManagedDatabaseCredential as findManagedDatabaseCredentialRow,
  findManagedDatabaseOperationById as findManagedDatabaseOperationByIdRow,
  findManagedDatabaseOperationByIdempotencyKey as findManagedDatabaseOperationByIdempotencyKeyRow,
  findManagedDatabaseOperationByKey as findManagedDatabaseOperationByKeyRow,
  findManagedDatabaseProjectAccess as findManagedDatabaseProjectAccessRow,
  findManagedDatabaseResource as findManagedDatabaseResourceRow,
  findManagedDatabaseResourceAndOperation as findManagedDatabaseResourceAndOperationRows,
  findManagedDatabaseResourceById as findManagedDatabaseResourceByIdRow,
  latestManagedDatabaseOperationSummary as latestManagedDatabaseOperationSummaryRow,
  listManagedDatabaseCredentials as listManagedDatabaseCredentialsRows,
  listManagedDatabaseResourceRows as listManagedDatabaseResourceRowsQuery,
  recordManagedDatabaseAudit as recordManagedDatabaseAuditRow,
  recordManagedDatabaseProviderProject as recordManagedDatabaseProviderProjectRow,
  recordManagedDatabaseRestoreFailure as recordManagedDatabaseRestoreFailureRow,
  setManagedDatabaseOperationStatus as setManagedDatabaseOperationStatusRow,
  setManagedDatabaseProvisioningNeedsReconciliation as setManagedDatabaseProvisioningNeedsReconciliationRow,
  setManagedDatabaseStatus as setManagedDatabaseStatusRow,
  updateManagedDatabaseOperation as updateManagedDatabaseOperationRow,
  updateManagedDatabaseOperationClaim as updateManagedDatabaseOperationClaimRow,
  updateManagedDatabaseResource as updateManagedDatabaseResourceRow,
  upsertManagedDatabaseCredential as upsertManagedDatabaseCredentialRow,
} from "@workspace/database/queries/managed-databases"

export interface ManagedDatabaseResource {
  id: string; projectId: string; environment: string; name: string; regionId: string; status: string
  providerProjectId: string | null; providerBranchId: string | null; providerDatabaseName: string | null
  providerDeletedAt: Date | null; recoveryExpiresAt: Date | null; createdBy: string; createdAt: Date; updatedAt: Date
}
export interface ManagedDatabaseOperation {
  id: string; databaseId: string; type: string; status: string; idempotencyKey: string
  providerOperationId: string | null; requestedBy: string; errorCode: string | null
  safeErrorSummary: string | null; createdAt: Date; updatedAt: Date
}
export interface ManagedDatabaseCredential {
  id: string; databaseId: string; purpose: string; roleName: string; encryptedUri: string; createdAt: Date
}
export interface ManagedDatabaseProjectAccess { id: string; organizationId: string; role: string; name: string }
export class ManagedDatabaseRestoreCompletionConflictError extends Error {}

export async function findManagedDatabaseProjectAccess(input: { userId: string; projectId: string }): Promise<ManagedDatabaseProjectAccess | null> { return findManagedDatabaseProjectAccessRow(input) }
export async function findManagedDatabaseResource(input: { databaseId: string; projectId: string }): Promise<ManagedDatabaseResource | null> { return findManagedDatabaseResourceRow(input) }
export async function findManagedDatabaseResourceById(databaseId: string): Promise<ManagedDatabaseResource | null> { return findManagedDatabaseResourceByIdRow(databaseId) }
export async function listManagedDatabaseResources(projectId: string): Promise<Array<Pick<ManagedDatabaseResource, "id" | "name" | "environment" | "regionId" | "status" | "providerDeletedAt" | "recoveryExpiresAt" | "createdAt">>> { return listManagedDatabaseResourceRowsQuery(projectId) }
export async function updateManagedDatabaseResource(input: { id: string; values: Partial<ManagedDatabaseResource> }): Promise<void> { return updateManagedDatabaseResourceRow(input) }
export async function updateManagedDatabaseOperation(input: { id: string; values: Partial<ManagedDatabaseOperation> }): Promise<void> { return updateManagedDatabaseOperationRow(input) }
export async function findManagedDatabaseOperationById(operationId: string): Promise<ManagedDatabaseOperation | undefined> { return findManagedDatabaseOperationByIdRow(operationId) }
export async function findManagedDatabaseOperationByIdempotencyKey(idempotencyKey: string): Promise<ManagedDatabaseOperation | undefined> { return findManagedDatabaseOperationByIdempotencyKeyRow(idempotencyKey) }
export async function findManagedDatabaseCreateOperation(idempotencyKey: string): Promise<{ operation: ManagedDatabaseOperation; resource: ManagedDatabaseResource } | undefined> { return findManagedDatabaseCreateOperationRow(idempotencyKey) }
export async function findLatestManagedDatabaseOperation(input: { databaseId: string; type?: string }): Promise<ManagedDatabaseOperation | undefined> { return findLatestManagedDatabaseOperationRow(input) }
export async function findManagedDatabaseOperationByKey(input: { databaseId: string; idempotencyKey: string }): Promise<ManagedDatabaseOperation | undefined> { return findManagedDatabaseOperationByKeyRow(input) }
export async function createManagedDatabaseIntent(input: {
  resource: { id: string; projectId: string; environment: string; name: string; regionId: string; status: string; createdBy: string }
  operation: { id: string; databaseId: string; type: string; status: string; idempotencyKey: string; requestedBy: string; createdAt: Date; updatedAt: Date }
  audit: { id: string; databaseId: string; actorId: string; action: string }
}): Promise<void> { return createManagedDatabaseIntentRows(input) }
export async function findManagedDatabaseCredential(input: { databaseId: string; purpose: string }): Promise<ManagedDatabaseCredential | undefined> { return findManagedDatabaseCredentialRow(input) }
export async function listManagedDatabaseCredentials(input: { databaseId: string; purposes: string[] }): Promise<ManagedDatabaseCredential[]> { return listManagedDatabaseCredentialsRows(input) }
export async function upsertManagedDatabaseCredential(input: { id: string; databaseId: string; purpose: string; roleName: string; encryptedUri: string }): Promise<ManagedDatabaseCredential | undefined> { return upsertManagedDatabaseCredentialRow(input) }
export async function recordManagedDatabaseAudit(input: { id: string; databaseId: string; actorId: string; action: string }): Promise<void> { return recordManagedDatabaseAuditRow(input) }
export async function createManagedDatabaseOperation(input: { id: string; databaseId: string; type: string; status: string; idempotencyKey: string; requestedBy: string }): Promise<void> { return createManagedDatabaseOperationRow(input) }
export async function recordManagedDatabaseProviderProject(input: { databaseId: string; operationId: string; projectId: string; branchId: string | null; databaseName: string; ownerCredential?: { id: string; encryptedUri: string }; providerOperationId?: string; updatedAt: Date }): Promise<void> { return recordManagedDatabaseProviderProjectRow(input) }
export async function setManagedDatabaseStatus(input: { databaseId: string; status: string; updatedAt: Date }): Promise<void> { return setManagedDatabaseStatusRow(input) }
export async function setManagedDatabaseOperationStatus(input: { operationId: string; status: string; errorCode?: string | null; safeErrorSummary?: string | null; updatedAt: Date }): Promise<void> { return setManagedDatabaseOperationStatusRow(input) }
export async function setManagedDatabaseProvisioningNeedsReconciliation(input: { databaseId: string; operationId: string; errorCode: string; safeErrorSummary: string; updatedAt: Date }): Promise<void> { return setManagedDatabaseProvisioningNeedsReconciliationRow(input) }
export async function findManagedDatabaseResourceAndOperation(input: { databaseId: string; operationId: string }): Promise<{ resource: ManagedDatabaseResource | null; operation: ManagedDatabaseOperation | undefined }> { return findManagedDatabaseResourceAndOperationRows(input) }
export async function latestManagedDatabaseOperationSummary(databaseId: string): Promise<{ type: string; errorCode: string | null } | undefined> { return latestManagedDatabaseOperationSummaryRow(databaseId) }
export async function updateManagedDatabaseOperationClaim(input: { operationId: string; expectedUpdatedAt: Date; values: Partial<ManagedDatabaseOperation> }): Promise<{ id: string; updatedAt: Date } | null> { return updateManagedDatabaseOperationClaimRow(input) }
export async function expireManagedDatabaseRestore(input: { databaseId: string; resourceStatus: string; recoveryExpiresAt: Date | null; operation?: Pick<ManagedDatabaseOperation, "id" | "status" | "updatedAt">; operationId: string; idempotencyKey: string; userId: string; expiredAt: Date; auditId: string; errorCode: string; safeErrorSummary: string }): Promise<"changed" | "stale"> { return expireManagedDatabaseRestoreRows(input) }
export async function abandonManagedDatabaseRestore(input: { databaseId: string; operationId: string; staleBefore: Date; updatedAt: Date; errorCode: string; safeErrorSummary: string }): Promise<boolean> { return abandonManagedDatabaseRestoreRow(input) }
export async function claimManagedDatabaseRestore(input: { databaseId: string; expectedStatus: string; operation?: ManagedDatabaseOperation; operationId: string; idempotencyKey: string; userId: string; claimedAt: Date; auditId: string; claimErrorCode: string; auditAction: string }): Promise<boolean> { return claimManagedDatabaseRestoreRow(input) }
export async function completeManagedDatabaseRestore(input: { databaseId: string; operationId: string; claimUpdatedAt: Date; completedAt: Date }): Promise<{ resource: ManagedDatabaseResource; operation: ManagedDatabaseOperation } | null> {
  try {
    return await completeManagedDatabaseRestoreRows(input)
  } catch (error) {
    if (error instanceof DatabaseRestoreCompletionConflictError) throw new ManagedDatabaseRestoreCompletionConflictError(error.message)
    throw error
  }
}
export async function recordManagedDatabaseRestoreFailure(input: { databaseId: string; operationId: string; claimUpdatedAt: Date; failedAt: Date; errorCode: string; safeErrorSummary: string }): Promise<boolean> { return recordManagedDatabaseRestoreFailureRow(input) }
