import {
  beginManagedRelease,
  finalizeManagedRelease,
  listManagedReleasesForCaller,
  resolveManagedRelease,
  withdrawManagedRelease,
} from "./use-cases.js"
import {
  cleanupExpiredManagedReleaseUploads as cleanupExpiredManagedReleaseUploadsWithStorage,
  getManagedTemplateReleaseSummaries as getManagedTemplateReleaseSummariesWithStorage,
} from "./providers.js"

export {
  cleanupExpiredManagedReleaseUploads,
  type ManagedReleaseStagingStore,
} from "./lifecycle.js"
export {
  getManagedTemplateReleaseSummaries,
  type ManagedReleasePreviewStore,
  type ManagedTemplateReleaseSummary,
} from "./template-previews.js"
export {
  finalizeManagedReleaseUploadFromStaging,
  ManagedReleaseArchiveValidationError,
} from "./finalize-upload.js"
export {
  beginManagedRelease,
  finalizeManagedRelease,
  listManagedReleasesForCaller,
  resolveManagedRelease,
  withdrawManagedRelease,
  ManagedReleaseUseCaseError,
} from "./use-cases.js"
export {
  cleanupExpiredManagedReleaseUploads as cleanupExpiredManagedReleaseUploadsWithStorage,
  getManagedTemplateReleaseSummaries as getManagedTemplateReleaseSummariesWithStorage,
} from "./providers.js"
export {
  createManagedReleaseUpload,
  failManagedReleaseUpload,
  finalizeManagedReleaseUpload,
  findManagedBlockTarget,
  findManagedReleaseTargetId,
  findManagedReleaseUpload,
  findManagedReleaseUploadByKey,
  findManagedReleaseVersion,
  findManagedTemplateTarget,
  findManagedReleaseOrganization,
  findManagedReleaseOrganizationDestination,
  getManagedReleaseById,
  getManagedReleaseMemberRole,
  getManagedReleaseTargetAccess,
  isCurrentManagedReleaseAdmin,
  listEligibleManagedReleases,
  listManagedReleases,
  listManagedReleaseVersions,
  listPublicPaidManagedReleaseTargets,
  withdrawManagedReleaseById,
  findManagedBlockReleaseRequirement,
  findManagedTemplateReleaseRequirement,
  ManagedReleaseInsertFailedError,
  ManagedReleaseUploadExpiredError,
  ManagedReleaseVersionNotNewerError,
  type ManagedReleaseListRow,
  type ManagedReleaseRecord,
  type ManagedReleaseUpload,
} from "./persistence.js"

export const managedReleaseCapabilities = Object.freeze({
  beginManagedRelease,
  cleanupExpiredManagedReleaseUploads:
    cleanupExpiredManagedReleaseUploadsWithStorage,
  finalizeManagedRelease,
  getManagedTemplateReleaseSummaries:
    getManagedTemplateReleaseSummariesWithStorage,
  listManagedReleasesForCaller,
  resolveManagedRelease,
  withdrawManagedRelease,
})
