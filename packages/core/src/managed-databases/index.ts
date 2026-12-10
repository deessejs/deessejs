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
} from "./use-cases.js"
import { deleteManagedDatabase } from "./deletion.js"
import { restoreManagedDatabase } from "./restoration.js"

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
} from "./neon.js"
export type { ExistingNeonDatabase, ProvisionedNeonDatabase } from "./neon.js"
export { decryptDatabaseUri, encryptDatabaseUri } from "./secrets.js"
export { provisionManagedDatabase, type ManagedDatabaseProvisioningInput } from "./provisioning.js"
export { deleteManagedDatabase, type ManagedDatabaseDeletionResult } from "./deletion.js"
export { restoreManagedDatabase, type ManagedDatabaseRestoreResult } from "./restoration.js"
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
} from "./use-cases.js"
export { ManagedDatabaseRestoreCompletionConflictError } from "./persistence.js"
export type {
  ManagedDatabaseCredential,
  ManagedDatabaseOperation,
  ManagedDatabaseProjectAccess,
  ManagedDatabaseResource,
} from "./types.js"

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
