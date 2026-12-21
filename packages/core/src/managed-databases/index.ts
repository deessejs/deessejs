import {
  authorizeManagedDatabaseProject,
  createManagedDatabase,
  getManagedDatabaseForCaller,
  getManagedDatabaseOverviewForCaller,
  inspectManagedDatabaseRows,
  inspectManagedDatabaseSchemas,
  inspectManagedDatabaseTables,
  listManagedDatabasesForCaller,
  retryManagedDatabaseProvisioning,
  revealManagedDatabaseConnection,
} from "@/managed-databases/use-cases.js"
import { deleteManagedDatabase } from "@/managed-databases/deletion.js"
import { restoreManagedDatabase } from "@/managed-databases/restoration.js"

export {
  NeonApiError,
  deleteNeonProject,
  grantMigrationPrivileges,
  listDatabaseSchemas,
  listDatabaseTables,
  listNeonBranchIds,
  neonProjectExists,
  provisionNeonDatabase,
  recoverNeonProject,
  retrieveDirectNeonUri,
  selectDatabaseRows,
} from "@/managed-databases/neon.js"
export type { ExistingNeonDatabase, ProvisionedNeonDatabase } from "@/managed-databases/neon.js"
export { decryptDatabaseUri, encryptDatabaseUri } from "@/managed-databases/secrets.js"
export { provisionManagedDatabase, type ManagedDatabaseProvisioningInput } from "@/managed-databases/provisioning.js"
export { deleteManagedDatabase, type ManagedDatabaseDeletionResult } from "@/managed-databases/deletion.js"
export { restoreManagedDatabase, type ManagedDatabaseRestoreResult } from "@/managed-databases/restoration.js"
export {
  authorizeManagedDatabaseProject,
  createManagedDatabase,
  getManagedDatabaseViewerUri,
  getManagedDatabaseForCaller,
  getManagedDatabaseOverviewForCaller,
  inspectManagedDatabaseRows,
  inspectManagedDatabaseSchemas,
  inspectManagedDatabaseTables,
  listManagedDatabasesForCaller,
  retryManagedDatabaseProvisioning,
  revealManagedDatabaseConnection,
} from "@/managed-databases/use-cases.js"
export { ManagedDatabaseRestoreCompletionConflictError } from "@/managed-databases/persistence.js"
export type {
  ManagedDatabaseCredential,
  ManagedDatabaseOperation,
  ManagedDatabaseProjectAccess,
  ManagedDatabaseResource,
} from "@/managed-databases/types.js"

export const managedDatabaseCapabilities = Object.freeze({
  authorizeManagedDatabaseProject,
  createManagedDatabase,
  deleteManagedDatabase,
  getManagedDatabaseForCaller,
  getManagedDatabaseOverviewForCaller,
  inspectManagedDatabaseRows,
  inspectManagedDatabaseSchemas,
  inspectManagedDatabaseTables,
  listManagedDatabasesForCaller,
  restoreManagedDatabase,
  retryManagedDatabaseProvisioning,
  revealManagedDatabaseConnection,
})
