import {
  cleanupExpiredManagedReleaseUploads as cleanupExpiredUploads,
  getManagedTemplateReleaseSummaries as getReleaseSummaries,
} from "@workspace/core/managed-releases"
import { getManagedReleaseStorage } from "./managed-release-storage.js"

/** Composes release domain operations with the configured storage adapters. */
export function cleanupExpiredManagedReleaseUploads(limit = 50) {
  return cleanupExpiredUploads({
    limit,
    getStagingStore: () => getManagedReleaseStorage().staging,
  })
}

export function getManagedTemplateReleaseSummaries(
  templateIds: string[],
  options: { includePreviews?: boolean } = {}
) {
  return getReleaseSummaries(templateIds, {
    ...options,
    getPreviewStore: () => getManagedReleaseStorage().sealed,
  })
}
