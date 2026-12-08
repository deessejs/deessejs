export interface ManagedDatabaseResource {
  id: string
  projectId: string
  environment: string
  name: string
  regionId: string
  status: string
  providerProjectId: string | null
  providerBranchId: string | null
  providerDatabaseName: string | null
  providerDeletedAt: Date | null
  recoveryExpiresAt: Date | null
  createdBy: string
  createdAt: Date
  updatedAt: Date
}

export interface ManagedDatabaseOperation {
  id: string
  databaseId: string
  type: string
  status: string
  idempotencyKey: string
  providerOperationId: string | null
  requestedBy: string
  errorCode: string | null
  safeErrorSummary: string | null
  createdAt: Date
  updatedAt: Date
}

export interface ManagedDatabaseCredential {
  id: string
  databaseId: string
  purpose: string
  roleName: string
  encryptedUri: string
  createdAt: Date
}

export interface ManagedDatabaseProjectAccess {
  id: string
  organizationId: string
  role: string
  name: string
}
