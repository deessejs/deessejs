import {
  cleanupExpiredManagedReleaseUploads as cleanupExpiredUploads,
} from "./lifecycle.js"
import { getManagedTemplateReleaseSummaries as getReleaseSummaries } from "./template-previews.js"
import { getManagedReleaseStorage } from "./storage.js"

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
